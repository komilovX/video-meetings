import { NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../../prisma/prisma.service';
import { RecordingContentResult } from '../../recordings.types';
import { GetRecordingContentQuery } from '../get-recording-content.query';

@QueryHandler(GetRecordingContentQuery)
export class GetRecordingContentHandler implements IQueryHandler<
  GetRecordingContentQuery,
  RecordingContentResult
> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    query: GetRecordingContentQuery,
  ): Promise<RecordingContentResult> {
    const { meetingId, recordingId, userId, userEmail } = query;

    const recording = await this.prisma.recording.findFirst({
      where: { id: recordingId, meetingId },
      include: { meeting: true },
    });

    if (
      !recording ||
      (recording.meeting.ownerId !== userId &&
        !recording.meeting.participants.includes(userEmail))
    ) {
      throw new NotFoundException('Recording not found');
    }

    return {
      storagePath: recording.storagePath,
      originalName: recording.originalName,
      mimeType: recording.mimeType,
      size: recording.size,
    };
  }
}
