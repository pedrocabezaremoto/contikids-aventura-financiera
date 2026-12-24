import { BadRequestException, Controller, Get, Header, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard, CurrentUser, Roles } from '../auth/auth.guard';
import type { TokenPayload } from '../auth/auth.types';
import { TeacherService } from './teacher.service';

@ApiTags('teacher')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Roles('TEACHER')
@Controller({ path: 'teacher', version: '1' })
export class TeacherController {
  constructor(private readonly teacher: TeacherService) {}

  @Get('sections')
  @Header('Cache-Control', 'private, no-store')
  sections(@CurrentUser() user: TokenPayload) {
    return this.teacher.sections(user.sub);
  }

  @Get('dashboard')
  @Header('Cache-Control', 'private, no-store')
  dashboard(@CurrentUser() user: TokenPayload, @Query('sectionId') id: string) {
    if (typeof id !== 'string' || !/^[1-9]\d*$/.test(id) || Number(id) > 2147483647) {
      throw new BadRequestException('Selecciona una sección válida');
    }
    return this.teacher.dashboard(user.sub, Number(id));
  }
}
