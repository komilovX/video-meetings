import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { FileInterceptor } from '@nestjs/platform-express';
import { createReadStream } from 'fs';
import type { Response } from 'express';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { DeleteRecordingCommand } from './commands/delete-recording.command';
import { UploadRecordingCommand } from './commands/upload-recording.command';
import { GetRecordingContentQuery } from './queries/get-recording-content.query';
import { GetRecordingsByMeetingQuery } from './queries/get-recordings-by-meeting.query';
import { DEFAULT_MAX_UPLOAD_SIZE_BYTES } from './recordings.constants';
import {
  RecordingContentResult,
  RecordingListItemResult,
  RecordingResult,
} from './recordings.types';
import { recordingsStorage } from './recordings.storage';

function buildContentDisposition(
  type: 'inline' | 'attachment',
  filename: string,
): string {
  // eslint-disable-next-line no-control-regex
  const sanitized = filename.replace(/[\x00-\x1f\x7f]/g, '');
  const fallback = sanitized.replace(/"/g, '');
  const encoded = encodeURIComponent(sanitized);
  return `${type}; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

@UseGuards(JwtAuthGuard)
@Controller('meetings/:meetingId/recordings')
export class RecordingsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  list(
    @Param('meetingId') meetingId: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RecordingListItemResult[]> {
    return this.queryBus.execute(
      new GetRecordingsByMeetingQuery(meetingId, user.sub, user.email),
    );
  }

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      storage: recordingsStorage,
      limits: { fileSize: DEFAULT_MAX_UPLOAD_SIZE_BYTES },
    }),
  )
  upload(
    @Param('meetingId') meetingId: string,
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<RecordingResult> {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    return this.commandBus.execute(
      new UploadRecordingCommand(meetingId, user.sub, file),
    );
  }

  @Get(':id/content')
  async content(
    @Param('meetingId') meetingId: string,
    @Param('id') id: string,
    @Query('download') download: string | undefined,
    @CurrentUser() user: AuthenticatedUser,
    @Res({ passthrough: true }) res: Response,
  ): Promise<StreamableFile> {
    const recording: RecordingContentResult = await this.queryBus.execute(
      new GetRecordingContentQuery(meetingId, id, user.sub, user.email),
    );

    res.set({
      'Content-Type': recording.mimeType,
      'Content-Length': recording.size.toString(),
      'Content-Disposition': buildContentDisposition(
        download === 'true' ? 'attachment' : 'inline',
        recording.originalName,
      ),
    });

    return new StreamableFile(createReadStream(recording.storagePath));
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('meetingId') meetingId: string,
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<void> {
    return this.commandBus.execute(
      new DeleteRecordingCommand(meetingId, id, user.sub),
    );
  }
}
