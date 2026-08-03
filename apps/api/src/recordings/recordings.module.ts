import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '../auth/auth.module';
import { UploadRecordingHandler } from './commands/handlers/upload-recording.handler';
import { RecordingsController } from './recordings.controller';

const CommandHandlers = [UploadRecordingHandler];

@Module({
  imports: [CqrsModule, AuthModule],
  controllers: [RecordingsController],
  providers: [...CommandHandlers],
})
export class RecordingsModule {}
