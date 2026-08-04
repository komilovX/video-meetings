import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { FileInterceptor } from '@nestjs/platform-express';
import type { AuthenticatedUser } from '../auth/auth.types';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UploadRecordingCommand } from './commands/upload-recording.command';
import { GetRecordingsByMeetingQuery } from './queries/get-recordings-by-meeting.query';
import { DEFAULT_MAX_UPLOAD_SIZE_BYTES } from './recordings.constants';
import { RecordingListItemResult, RecordingResult } from './recordings.types';
import { recordingsStorage } from './recordings.storage';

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
}
