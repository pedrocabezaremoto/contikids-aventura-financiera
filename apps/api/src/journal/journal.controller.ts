import { ledgerSubmission } from '@contikids/shared';
import {
  Body,
  BadRequestException,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsNumber,
  IsObject,
  IsString,
  MaxLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { AuthGuard, CurrentUser, Roles } from '../auth/auth.guard';
import type { TokenPayload } from '../auth/auth.types';
import { JournalService } from './journal.service';

class LineDto {
  @IsString() @MaxLength(32) accountCode!: string;
  @ValidateIf((_o, v) => v !== undefined) @IsNumber() debit?: number;
  @ValidateIf((_o, v) => v !== undefined) @IsNumber() credit?: number;
}
export class ReviewDto {
  @IsArray()
  @ArrayMaxSize(32)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => LineDto)
  lines!: LineDto[];
}

@ApiTags('journal')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Roles('STUDENT')
@Controller({ version: '1' })
export class JournalController {
  constructor(private readonly journal: JournalService) {}

  @Get('me/scenarios')
  list(@CurrentUser() user: TokenPayload) {
    return this.journal.list(user.sub);
  }

  @Get('scenarios/:id')
  detail(@CurrentUser() user: TokenPayload, @Param('id', ParseIntPipe) id: number) {
    return this.journal.detail(user.sub, id);
  }

  @Get('me/scenarios/:id/journal')
  entries(@CurrentUser() user: TokenPayload, @Param('id', ParseIntPipe) id: number) {
    return this.journal.entries(user.sub, id);
  }

  @Post('exercises/:id/journal-attempts')
  @HttpCode(200)
  review(
    @CurrentUser() user: TokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() input: ReviewDto,
  ) {
    return this.journal.review(user.sub, id, input.lines);
  }

  @Get('me/scenarios/:id/ledger')
  ledger(@CurrentUser() user: TokenPayload, @Param('id', ParseIntPipe) id: number) {
    return this.journal.ledger(user.sub, id);
  }

  @Post('me/scenarios/:id/ledger/complete')
  @HttpCode(200)
  complete(
    @CurrentUser() user: TokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
  ) {
    const parsed = ledgerSubmission.safeParse(body);
    if (!parsed.success)
      throw new BadRequestException('Revisa el formato de los movimientos y saldos.');
    return this.journal.complete(user.sub, id, parsed.data);
  }

  @Get('me/scenarios/:id/trial-balance')
  trialBalance(@CurrentUser() user: TokenPayload, @Param('id', ParseIntPipe) id: number) {
    return this.journal.trialBalance(user.sub, id);
  }

  @Post('me/scenarios/:id/trial-balance/complete')
  @HttpCode(200)
  completeTrial(
    @CurrentUser() user: TokenPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() body: unknown,
  ) {
    return this.journal.completeTrial(user.sub, id, body);
  }
}
