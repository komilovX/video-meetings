import { NotFoundException } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../../prisma/prisma.service';
import { MeetingResult } from '../../meetings.types';
import { GetMeetingByIdQuery } from '../get-meeting-by-id.query';

@QueryHandler(GetMeetingByIdQuery)
export class GetMeetingByIdHandler implements IQueryHandler<
  GetMeetingByIdQuery,
  MeetingResult
> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: GetMeetingByIdQuery): Promise<MeetingResult> {
    const meeting = await this.prisma.meeting.findUnique({
      where: { id: query.id },
    });

    if (
      !meeting ||
      (meeting.ownerId !== query.ownerId &&
        !meeting.participants.includes(query.userEmail))
    ) {
      throw new NotFoundException('Meeting not found');
    }

    return {
      id: meeting.id,
      title: meeting.title,
      date: meeting.date,
      participants: meeting.participants,
      isOwner: meeting.ownerId === query.ownerId,
    };
  }
}
