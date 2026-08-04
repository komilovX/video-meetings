import { NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../../prisma/prisma.service';
import { RecordingListItemResult } from '../../recordings.types';
import { GetRecordingsByMeetingQuery } from '../get-recordings-by-meeting.query';

@QueryHandler(GetRecordingsByMeetingQuery)
export class GetRecordingsByMeetingHandler implements IQueryHandler<
  GetRecordingsByMeetingQuery,
  RecordingListItemResult[]
> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(
    query: GetRecordingsByMeetingQuery,
  ): Promise<RecordingListItemResult[]> {
    const { meetingId, userId, userEmail } = query;

    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
    });

    if (
      !meeting ||
      (meeting.ownerId !== userId && !meeting.participants.includes(userEmail))
    ) {
      throw new NotFoundException('Meeting not found');
    }

    const recordings = await this.prisma.recording.findMany({
      where: { meetingId },
      orderBy: { createdAt: 'asc' },
      include: { uploader: true },
    });

    return recordings.map((recording) => ({
      id: recording.id,
      originalName: recording.originalName,
      mimeType: recording.mimeType,
      size: recording.size,
      createdAt: recording.createdAt,
      uploaderEmail: recording.uploader.email,
    }));
  }
}
