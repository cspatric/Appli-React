/**
 * One block of the profile, edited in a popup.
 *
 * Which block comes from the URL, and each kind gets its own small component so
 * that the editor hook is called once, with the types of the block it belongs
 * to, and no cast is needed to get them back.
 *
 * A save closes the popup: the request replaces the block whole and the page
 * behind re-reads it, so staying open would mean looking at a form whose job is
 * done. A failed save keeps it open, with the reason the server gave.
 *
 * And closing saves. Every one of these hands the popup `editor.commit`, which
 * sends the draft when there is one and answers whether it landed -- so the
 * close button, Escape and a press on the backdrop all finish the edit rather
 * than asking whether it should be thrown away.
 */
import { useCallback } from 'react';

import type {
  EditableSection,
  ProfileEntry,
  ProfileOverview,
  ProfileProject,
  RoadmapStep,
  SkillFamily,
  SpokenLanguage,
} from '../api/client';
import { useProfileEditor } from '../hooks/useProfileEditor';
import { useT } from '../i18n';
import { ENTRY_SECTIONS, SECTION_TITLES, type EntryLabels } from '../profile';
import { EntryEditor } from './EntryEditor';
import { HeaderEditor } from './HeaderEditor';
import { Modal } from './Modal';
import { ProjectEditor } from './ProjectEditor';
import { LanguageEditor } from './LanguageEditor';
import { RoadmapEditor } from './RoadmapEditor';
import { SkillEditor } from './SkillEditor';

type EntrySection = 'experience' | 'education' | 'courses' | 'certificates';

interface Props {
  target: EditableSection;
  profile: ProfileOverview;
  language: string;
  /** Called after a save, with the popup already on its way out. */
  onSaved: () => void;
  onClose: () => void;
}

const LABELS = Object.fromEntries(
  ENTRY_SECTIONS.map(({ key, labels }) => [key, labels]),
) as Record<EntrySection, EntryLabels>;

function HeaderDialog({ profile, language, onSaved, onClose }: Omit<Props, 'target'>) {
  const t = useT();
  const editor = useProfileEditor<Record<string, string>>(
    'header', profile.header, (draft) => ({ header: draft }), onSaved, language,
  );

  return (
    <Modal label={t(SECTION_TITLES.header)} onBeforeClose={editor.commit} onClose={onClose}>
      <HeaderEditor editor={editor} />
    </Modal>
  );
}

function EntriesDialog({ target, profile, language, onSaved, onClose }: Props & { target: EntrySection }) {
  const t = useT();
  const editor = useProfileEditor<ProfileEntry[]>(
    target, profile[target] ?? [], (draft) => ({ entries: draft }), onSaved, language,
  );

  return (
    <Modal label={t(SECTION_TITLES[target])} onBeforeClose={editor.commit} onClose={onClose}>
      <EntryEditor labels={LABELS[target]} editor={editor} />
    </Modal>
  );
}

function ProjectsDialog({ profile, language, onSaved, onClose }: Omit<Props, 'target'>) {
  const t = useT();
  const editor = useProfileEditor<ProfileProject[]>(
    'projects', profile.projects ?? [], (draft) => ({ projects: draft }), onSaved, language,
  );

  return (
    <Modal label={t(SECTION_TITLES.projects)} onBeforeClose={editor.commit} onClose={onClose}>
      <ProjectEditor editor={editor} />
    </Modal>
  );
}

function SkillsDialog({ profile, language, onSaved, onClose }: Omit<Props, 'target'>) {
  const t = useT();
  const editor = useProfileEditor<SkillFamily[]>(
    'skills',
    Object.entries(profile.skills).map(([label, technologies]) => ({ label, technologies })),
    (draft) => ({ skills: draft }),
    onSaved,
    language,
  );

  return (
    <Modal label={t(SECTION_TITLES.skills)} onBeforeClose={editor.commit} onClose={onClose}>
      <SkillEditor editor={editor} />
    </Modal>
  );
}

function RoadmapDialog({ profile, language, onSaved, onClose }: Omit<Props, 'target'>) {
  const t = useT();
  const editor = useProfileEditor<RoadmapStep[]>(
    'roadmap', profile.roadmap ?? [], (draft) => ({ roadmap: draft }), onSaved, language,
  );

  return (
    <Modal label={t(SECTION_TITLES.roadmap)} onBeforeClose={editor.commit} onClose={onClose}>
      <RoadmapEditor editor={editor} />
    </Modal>
  );
}

function LanguagesDialog({ profile, language, onSaved, onClose }: Omit<Props, 'target'>) {
  const t = useT();
  const editor = useProfileEditor<SpokenLanguage[]>(
    'languages', profile.languages ?? [], (draft) => ({ languages: draft }), onSaved, language,
  );

  return (
    <Modal label={t(SECTION_TITLES.languages)} onBeforeClose={editor.commit} onClose={onClose}>
      <LanguageEditor editor={editor} />
    </Modal>
  );
}

export function ProfileSectionDialog({ target, onSaved, onClose, ...rest }: Props) {
  // A saved block has nothing left to edit, so the popup goes away and the page
  // behind re-reads what was written. A failed save keeps both.
  const saved = useCallback(() => {
    onSaved();
    onClose();
  }, [onSaved, onClose]);

  const shared = { ...rest, onSaved: saved, onClose };

  if (target === 'header') return <HeaderDialog {...shared} />;
  if (target === 'skills') return <SkillsDialog {...shared} />;
  if (target === 'projects') return <ProjectsDialog {...shared} />;
  if (target === 'languages') return <LanguagesDialog {...shared} />;
  if (target === 'roadmap') return <RoadmapDialog {...shared} />;

  return <EntriesDialog target={target} {...shared} />;
}
