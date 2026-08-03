import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { unlink } from 'fs/promises';
import { PrismaService } from '../../../prisma/prisma.service';
import { RecordingResult } from '../../recordings.types';
import { UploadRecordingCommand } from '../upload-recording.command';

const ALLOWED_MIME_TYPES = /^(video|audio)\//;
const DEFAULT_MAX_UPLOAD_SIZE_BYTES = 500 * 1024 * 1024;

@CommandHandler(UploadRecordingCommand)
export class UploadRecordingHandler implements ICommandHandler<
  UploadRecordingCommand,
  RecordingResult
> {
  constructor(private readonly prisma: PrismaService) {}

  async execute(command: UploadRecordingCommand): Promise<RecordingResult> {
    const { meetingId, uploaderId, file } = command;

    const meeting = await this.prisma.meeting.findUnique({
      where: { id: meetingId },
    });

    if (!meeting) {
      await this.cleanup(file);
      throw new NotFoundException('Meeting not found');
    }

    if (meeting.ownerId !== uploaderId) {
      await this.cleanup(file);
      throw new ForbiddenException(
        'Only the meeting owner can upload recordings',
      );
    }

    if (!ALLOWED_MIME_TYPES.test(file.mimetype)) {
      await this.cleanup(file);
      throw new BadRequestException('Only video or audio files are allowed');
    }

    const maxSize =
      Number(process.env.RECORDING_MAX_UPLOAD_SIZE_BYTES) ||
      DEFAULT_MAX_UPLOAD_SIZE_BYTES;

    if (file.size > maxSize) {
      await this.cleanup(file);
      throw new BadRequestException('File exceeds the maximum allowed size');
    }

    const recording = await this.prisma.recording.create({
      data: {
        meetingId,
        uploaderId,
        fileName: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        storagePath: file.path,
      },
    });

    return {
      id: recording.id,
      meetingId: recording.meetingId,
      uploaderId: recording.uploaderId,
      originalName: recording.originalName,
      mimeType: recording.mimeType,
      size: recording.size,
      createdAt: recording.createdAt,
    };
  }

  private async cleanup(file: Express.Multer.File): Promise<void> {
    await unlink(file.path).catch(() => undefined);
  }
}
