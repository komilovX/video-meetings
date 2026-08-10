import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PrismaService } from '../../../prisma/prisma.service';
import { MeetingResult } from '../../meetings.types';
import { CreateMeetingCommand } from '../create-meeting.command';

@CommandHandler(CreateMeetingCommand)
export class CreateMeetingHandler implements ICommandHandler<
  CreateMeetingCommand,
  MeetingResult
> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: CreateMeetingCommand): Promise<MeetingResult> {
    const { title, date, participants, ownerId } = command;

    const meeting = await this.prisma.meeting.create({
      data: {
        title,
        date: new Date(date),
        participants,
        ownerId,
      },
    });

    return {
      id: meeting.id,
      title: meeting.title,
      date: meeting.date,
      participants: meeting.participants,
      isOwner: true,
    };
  }
}
