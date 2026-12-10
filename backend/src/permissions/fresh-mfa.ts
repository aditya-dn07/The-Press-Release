import { ForbiddenException } from '@nestjs/common';

export class StepUpRequired extends ForbiddenException {
  constructor() { super('Recent MFA required'); }
}

export const sensitivePermissions = new Set([
  'staff.invite', 'staff.changeRole', 'staff.status', 'staff.recovery', 'reader.export',
  'reader.suspend', 'reader.restore', 'org.verify',
]);
