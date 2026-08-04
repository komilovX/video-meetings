import { ForbiddenException, Logger, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { unlink } from 'fs/promises';
import { Prisma } from '../../../../generated/prisma/client';
import { PrismaService } from '../../../prisma/prisma.service';
import { DeleteRecordingCommand } from '../delete-recording.command';

@CommandHandler(DeleteRecordingCommand)
export class DeleteRecordingHandler implements ICommandHandler<
  DeleteRecordingCommand,
  void
> {
  private readonly logger = new Logger(DeleteRecordingHandler.name);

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

    try {
      await this.prisma.recording.delete({ where: { id: recordingId } });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Recording not found');
      }
      throw error;
    }

    await unlink(recording.storagePath).catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code === 'ENOENT') {
          return;
        }
        this.logger.warn(
          `Failed to remove recording file ${recording.storagePath}: ${error.message}`,
        );
      },
    );
  }
}
