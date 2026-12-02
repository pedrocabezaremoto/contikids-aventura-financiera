import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ProgressModule } from '../progress/progress.module';
import { RewardsService } from '../rewards/rewards.service';
import { JournalController } from './journal.controller';
import { JournalService } from './journal.service';

@Module({
  imports: [AuthModule, ProgressModule],
  controllers: [JournalController],
  providers: [JournalService, RewardsService],
})
export class JournalModule {}
