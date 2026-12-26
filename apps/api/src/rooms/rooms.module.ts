import { Module, forwardRef } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RealtimeModule } from '../realtime/realtime.module';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';
import { MatchesService } from './matches.service';

@Module({
  imports: [AuthModule, forwardRef(() => RealtimeModule)],
  controllers: [RoomsController],
  providers: [RoomsService, MatchesService],
  exports: [RoomsService, MatchesService],
})
export class RoomsModule {}
