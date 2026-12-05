import { APPOINTMENT_STATUS_LABELS, type AppointmentView } from '@dentclub/shared';
import type { ReactNode } from 'react';
import { hm } from '../format';

/** Randevunun tek satırlık özeti: pano ve listelerde ortak. */
export function AppointmentRow({ a, actions }: { a: AppointmentView; actions?: ReactNode }) {
  return (
    <li className={`appt st-${a.status}`}>
      <time>{hm(a.startsAt)}</time>
      <div className="appt-body">
        <strong>
          {a.patient.name}
          {a.isEmergency && <span className="badge warn">Acil</span>}
          {a.patient.noShowCount >= 2 && <span className="badge warn">{a.patient.noShowCount} kez gelmedi</span>}
        </strong>
        <small>
          {[a.procedure?.name, a.doctor.name, a.unit?.name].filter(Boolean).join(' · ')}
        </small>
      </div>
      <span className="status">{APPOINTMENT_STATUS_LABELS[a.status]}</span>
      {actions && <div className="appt-actions">{actions}</div>}
    </li>
  );
}
