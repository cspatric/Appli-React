/**
 * What the vacancy wanted and the profile does not have.
 *
 * The list is the point of the whole reading. A match score says how far off
 * this application is; this says what would close the distance — and each line
 * carries the model's reason for why *this* skill is worth it for *this*
 * profile, not a definition of the technology.
 *
 * Each one can be sent to the roadmap, unlearned. That is the honest place for
 * it: the roadmap is a plan and is never given to the generator, so adding
 * something here cannot leak into a resume as a claim.
 */
import { useState } from 'react';

import type { SkillGap } from '../api/client';
import { useT } from '../i18n';

interface Props {
  gaps: SkillGap[];
  /** Absent when there is nowhere to add it to — an unsaved profile, say. */
  onAdd?: (skill: string) => Promise<void>;
}

export function SkillGaps({ gaps, onAdd }: Props) {
  const t = useT();
  const [added, setAdded] = useState<string[]>([]);
  const [busy, setBusy] = useState<string | null>(null);

  if (gaps.length === 0) {
    return (
      <p className="faint">{t('gaps.none')}</p>
    );
  }

  const add = async (skill: string) => {
    if (!onAdd) return;

    setBusy(skill);

    try {
      await onAdd(skill);
      setAdded((current) => [...current, skill]);
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="gap-list">
      {gaps.map((gap) => (
        <div className="gap" key={gap.skill}>
          <div className="gap-head">
            <span className="gap-skill">{gap.skill}</span>
            {onAdd &&
              (added.includes(gap.skill) ? (
                <span className="pill ready">{t('gaps.onRoadmap')}</span>
              ) : (
                <button
                  type="button"
                  className="ghost small"
                  disabled={busy === gap.skill}
                  onClick={() => void add(gap.skill)}
                >
                  {t(busy === gap.skill ? 'gaps.adding' : 'gaps.add')}
                </button>
              ))}
          </div>
          {gap.why && <p className="muted">{gap.why}</p>}
        </div>
      ))}
    </div>
  );
}
