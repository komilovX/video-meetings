import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { unlink } from 'fs/promises';
import { PrismaService } from '../../../prisma/prisma.service';
import { DeleteRecordingCommand } from '../delete-recording.command';

@CommandHandler(DeleteRecordingCommand)
export class DeleteRecordingHandler implements ICommandHandler<
  DeleteRecordingCommand,
  void
> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: DeleteRecordingCommand): Promise<void> {
    const { meetingId, recordingId, requesterId } = command;

    const recording = await this.prisma.recording.findFirst({
      where: { id: recordingId, meetingId },
      include: { meeting: true },
    });

    if (!recording) {
      throw new NotFoundException('Recording not found');
    }

    if (recording.meeting.ownerId !== requesterId) {
      throw new ForbiddenException(
        'Only the meeting owner can delete recordings',
      );
    }

    await this.prisma.recording.delete({ where: { id: recordingId } });
    await unlink(recording.storagePath).catch(() => undefined);
  }
}
