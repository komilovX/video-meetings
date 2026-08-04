import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthModule } from '../auth/auth.module';
import { DeleteRecordingHandler } from './commands/handlers/delete-recording.handler';
import { UploadRecordingHandler } from './commands/handlers/upload-recording.handler';
import { GetRecordingContentHandler } from './queries/handlers/get-recording-content.handler';
import { GetRecordingsByMeetingHandler } from './queries/handlers/get-recordings-by-meeting.handler';
import { RecordingsController } from './recordings.controller';

const CommandHandlers = [UploadRecordingHandler, DeleteRecordingHandler];
const QueryHandlers = [
  GetRecordingsByMeetingHandler,
  GetRecordingContentHandler,
];

@Module({
  imports: [CqrsModule, AuthModule],
  controllers: [RecordingsController],
  providers: [...CommandHandlers, ...QueryHandlers],
})
export class RecordingsModule {}
