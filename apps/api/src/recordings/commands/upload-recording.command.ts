export class UploadRecordingCommand {
  constructor(
    public readonly meetingId: string,
    public readonly uploaderId: string,
    public readonly file: Express.Multer.File,
  ) {}
}
