import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../../prisma/prisma.service';
import { MeetingResult } from '../../meetings.types';
import { GetMeetingsQuery } from '../get-meetings.query';

@QueryHandler(GetMeetingsQuery)
export class GetMeetingsHandler implements IQueryHandler<
  GetMeetingsQuery,
  MeetingResult[]
> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(query: GetMeetingsQuery): Promise<MeetingResult[]> {
    const meetings = await this.prisma.meeting.findMany({
      where: { ownerId: query.ownerId },
    });

    return meetings.map((meeting) => ({
      id: meeting.id,
      title: meeting.title,
      date: meeting.date,
      participants: meeting.participants,
      isOwner: true,
    }));
  }
}
