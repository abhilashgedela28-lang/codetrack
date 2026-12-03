import React, { useEffect, useState } from 'react';
import { AlertCircle, ArrowUpRight, BookOpen, BookText, ChevronDown, Code2, Pencil, Play, Plus, Trash2, Video, Link2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.js';
import { CourseSection, CourseSectionType } from '../types/client.js';
import { apiFetch } from '../utils/api.js';

type ChapterDraft = { title: string; content: string; problemUrl: string; youtubeUrl: string };

const emptyDraft = (): ChapterDraft => ({ title: '', content: '', problemUrl: '', youtubeUrl: '' });

const sectionLabels: Record<CourseSectionType, string> = {
  TEXT: 'Text / Material',
  PRACTICE: 'Practice Problems',
};

const mapSections = (sections: any[]): CourseSection[] => (sections ?? []).map(section => ({
  id: section.id,
  title: section.title,
  description: section.description ?? '',
  type: section.type === 'PRACTICE' ? 'PRACTICE' : 'TEXT',
  chapters: (section.chapters ?? []).map((chapter: any) => ({
    id: chapter.id,
    title: chapter.title,
    type: chapter.type === 'PRACTICE' ? 'PRACTICE' : 'TEXT',
    content: chapter.content ?? '',
    problemUrl: chapter.problemUrl ?? '',
    youtubeUrl: chapter.youtubeUrl ?? '',
  })),
}));

export const CoursePage: React.FC = () => {
  const { user } = useAuth();
  const [sections, setSections] = useState<CourseSection[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [courseVideoTitle, setCourseVideoTitle] = useState('');
  const [courseVideoUrl, setCourseVideoUrl] = useState('');
  const [sectionType, setSectionType] = useState<CourseSectionType>('TEXT');
  const [drafts, setDrafts] = useState<Record<string, ChapterDraft>>({});
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({});
  const [actionError, setActionError] = useState('');

  const fetchSections = async () => {
    if (!user) { setLoading(false); return; }
    try {
      const res = await apiFetch('/api/course/sections');
      if (!res.ok) throw new Error('Unable to load sections');
      const data = await res.json();
      setSections(mapSections(data.sections ?? []));
    } catch { setSections([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { void fetchSections(); }, [user?.id]);

  useEffect(() => {
    if (!user) return;
    const refresh = () => { void fetchSections(); };
    const interval = window.setInterval(refresh, 10000);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', refresh);
    };
  }, [user?.id]);

  const isAdmin = user?.role?.toUpperCase() === 'ADMIN';
  const itemCount = sections.reduce((sum, section) => sum + section.chapters.length, 0);

  const persist = async (nextSections: CourseSection[], changedSection: CourseSection) => {
    if (!isAdmin) return;
    setActionError('');
    setSaving(true);
    try {
      const res = await apiFetch('/api/course/sections', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changedSection),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to save section');
      await fetchSections();
    } catch (error) {
      setActionError((error as Error).message);
      await fetchSections();
    } finally { setSaving(false); }
  };

  const addSection = async () => {
    if (!isAdmin || !title.trim()) return;
    const initialChapter = courseVideoTitle.trim() && courseVideoUrl.trim()
      ? [{
          id: `chapter_${Date.now()}_${Math.random().toString(16).slice(2)}`,
          title: courseVideoTitle.trim(),
          type: 'TEXT' as CourseSectionType,
          content: '',
          problemUrl: '',
          youtubeUrl: courseVideoUrl.trim(),
        }]
      : [];
    const section: CourseSection = {
      id: `section_${Date.now()}_${Math.random().toString(16).slice(2)}`,
      title: title.trim(),
      description: description.trim(),
      type: sectionType,
      chapters: initialChapter,
    };
    const next = [section, ...sections];
    setSections(next);
    setTitle(''); setDescription(''); setCourseVideoTitle(''); setCourseVideoUrl(''); setSectionType('TEXT');
    await persist(next, section);
  };

  const updateDraft = (sectionId: string, patch: Partial<ChapterDraft>) => {
    setDrafts(prev => ({ ...prev, [sectionId]: { ...(prev[sectionId] ?? emptyDraft()), ...patch } }));
  };

  const addChapter = async (sectionId: string) => {
    if (!isAdmin) return;
    const draft = drafts[sectionId] ?? emptyDraft();
    if (!draft.title.trim()) return;
    const next = sections.map(section => section.id !== sectionId ? section : {
      ...section,
      chapters: [...section.chapters, {
        id: `chapter_${Date.now()}_${Math.random().toString(16).slice(2)}`,
        title: draft.title.trim(), type: section.type, content: draft.content.trim(),
        problemUrl: draft.problemUrl.trim(), youtubeUrl: draft.youtubeUrl.trim(),
      }],
    });
    setSections(next);
    setDrafts(prev => ({ ...prev, [sectionId]: emptyDraft() }));
    await persist(next, next.find(section => section.id === sectionId)!);
  };

  const removeChapter = async (sectionId: string, chapterId: string) => {
    if (!isAdmin) return;
    if (!window.confirm('Delete this chapter?')) return;
    const previous = sections;
    const next = sections.map(section => section.id === sectionId
      ? { ...section, chapters: section.chapters.filter(chapter => chapter.id !== chapterId) }
      : section);
    setSections(next);
    try {
      await persist(next, next.find(section => section.id === sectionId)!);
    } catch {
      setSections(previous);
    }
  };

  const removeSection = async (sectionId: string) => {
    if (!isAdmin) return;
    if (!window.confirm('Delete this concept course and all of its chapters?')) return;
    const previous = sections;
    setSections(current => current.filter(section => section.id !== sectionId));
    setActionError('');
    try {
      const res = await apiFetch(`/api/course/sections/${sectionId}`, { method: 'DELETE' });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Unable to delete section');
      await fetchSections();
    } catch (error) {
      setSections(previous);
      setActionError((error as Error).message);
    }
  };

  const editSection = async (section: CourseSection) => {
    if (!isAdmin) return;
    const titleValue = window.prompt('Module title', section.title)?.trim();
    if (!titleValue) return;
    const descriptionValue = window.prompt('Module description', section.description) ?? section.description;
    const next = sections.map(item => item.id === section.id ? { ...item, title: titleValue, description: descriptionValue.trim() } : item);
    setSections(next);
    await persist(next, next.find(item => item.id === section.id)!);
  };

  const editChapter = async (sectionId: string, chapterId: string) => {
    if (!isAdmin) return;
    const section = sections.find(item => item.id === sectionId);
    const chapter = section?.chapters.find(item => item.id === chapterId);
    if (!chapter) return;
    const titleValue = window.prompt('Chapter title', chapter.title)?.trim();
    if (!titleValue) return;
    const contentValue = window.prompt('Chapter content', chapter.content) ?? chapter.content;
    const next = sections.map(item => item.id !== sectionId ? item : {
      ...item,
      chapters: item.chapters.map(child => child.id === chapterId ? { ...child, title: titleValue, content: contentValue } : child),
    });
    setSections(next);
    await persist(next, next.find(item => item.id === sectionId)!);
  };

  if (!user) return (
    <div className="max-w-lg mx-auto py-16 px-4 text-center">
      <AlertCircle className="w-8 h-8 text-rose-500 mx-auto mb-2" />
      <h2 className="text-base font-bold text-slate-900">Sign in required</h2>
      <p className="text-slate-500 mt-1">Please log in to view concept videos.</p>
    </div>
  );

  return (
    <div className="w-full px-4 sm:px-6 lg:px-10 xl:px-14 py-8 space-y-8">
      <div className="pb-4 border-b border-slate-200">
        <div className="flex items-center gap-2 text-indigo-600"><Video className="w-5 h-5" /><span className="text-xs font-semibold uppercase tracking-[0.2em]">Concept Library</span></div>
        <h1 className="text-2xl font-bold text-slate-900 mt-2">Concept Videos</h1>
        <p className="text-xs text-slate-500 mt-1">{isAdmin ? 'Create concept categories and post YouTube lessons for each topic.' : 'Watch instructor-posted videos and learn each competitive programming concept.'}</p>
        {actionError && <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">{actionError}</p>}
      </div>

      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex items-center justify-between"><div className="flex items-center gap-2 font-semibold"><BookText className="w-4 h-4 text-indigo-600" />Course Overview</div><span className="bg-slate-100 text-slate-700 text-[10px] font-semibold px-2 py-1 rounded-full">{sections.length} modules / {itemCount} items</span></div>
        {loading ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500 text-sm">Loading course sections...</div>
        ) : sections.length === 0 ? (
          <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center text-slate-500 text-sm">{isAdmin ? 'No sections created yet.' : 'No course content is available yet.'}</div>
        ) : sections.map(section => {
          const draft = drafts[section.id] ?? emptyDraft();
          const isOpen = openSections[section.id] ?? false;
          return (
            <div key={section.id} className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="w-full flex items-center gap-4 p-5 bg-slate-900 text-white">
                <button
                  type="button"
                  onClick={() => setOpenSections(prev => ({ ...prev, [section.id]: !isOpen }))}
                  className="flex-1 min-w-0 flex items-center gap-3 text-left"
                >
                  {section.type === 'TEXT' ? <BookText className="w-5 h-5 text-indigo-300 shrink-0" /> : <Code2 className="w-5 h-5 text-emerald-300 shrink-0" />}
                  <div className="min-w-0">
                    <div className="text-[10px] uppercase tracking-[0.18em] text-slate-400">{sectionLabels[section.type]} · {section.chapters.length} chapters</div>
                    <h2 className="text-lg sm:text-xl font-bold truncate">{section.title}</h2>
                    {section.description && <p className="text-xs text-slate-300 mt-1 truncate">{section.description}</p>}
                  </div>
                  <ChevronDown className={`w-5 h-5 ml-auto shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isAdmin && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button onClick={() => void editSection(section)} className="text-slate-300 hover:text-white hover:bg-white/10 p-2 rounded-lg" aria-label="Edit module"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => void removeSection(section.id)} className="text-rose-300 hover:text-white hover:bg-rose-500/30 p-2 rounded-lg" aria-label="Remove module"><Trash2 className="w-4 h-4" /></button>
                  </div>
                )}
              </div>

              {isOpen && (
                <div className="p-5">
                  {isAdmin && (
                    <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1.1fr_1.4fr_.8fr_180px] items-end">
                        <div><label className="block text-[11px] font-medium text-slate-600 mb-1">Chapter title</label><input value={draft.title} onChange={e => updateDraft(section.id, { title: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" /></div>
                        {section.type === 'PRACTICE' && <div><label className="block text-[11px] font-medium text-slate-600 mb-1">Question link</label><input value={draft.problemUrl} onChange={e => updateDraft(section.id, { problemUrl: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" /></div>}
                        <div className={section.type === 'TEXT' ? 'md:col-span-2' : ''}><label className="block text-[11px] font-medium text-slate-600 mb-1">YouTube video link</label><input value={draft.youtubeUrl} onChange={e => updateDraft(section.id, { youtubeUrl: e.target.value })} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" /></div>
                        <div className="md:col-span-2"><label className="block text-[11px] font-medium text-slate-600 mb-1">Content</label><textarea value={draft.content} onChange={e => updateDraft(section.id, { content: e.target.value })} rows={4} className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm bg-white" /></div>
                      </div>
                      <div className="flex justify-end"><button disabled={!draft.title.trim()} onClick={() => void addChapter(section.id)} className="inline-flex items-center gap-2 bg-indigo-600 text-white px-3 py-2 rounded-lg text-sm font-semibold disabled:opacity-60"><Plus className="w-4 h-4" />Add chapter</button></div>
                    </div>
                  )}

                  <div className="space-y-3 pt-4">
                    {section.chapters.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500 text-center">No lessons in this module yet.</div>
                    ) : section.chapters.map(chapter => (
                      <div key={chapter.id} className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="flex items-start justify-between">
                          <div><h3 className="text-sm font-bold text-slate-800">{chapter.title}</h3><p className="text-[11px] uppercase tracking-[0.18em] text-slate-400 mt-1">{section.type === 'TEXT' ? 'Material' : 'Practice'}</p></div>
                          {isAdmin && (
                            <div className="flex items-center gap-1">
                              <button onClick={() => void editChapter(section.id, chapter.id)} className="text-indigo-600 hover:bg-indigo-50 p-1.5 rounded-md" aria-label="Edit chapter"><Pencil className="w-4 h-4" /></button>
                              <button onClick={() => void removeChapter(section.id, chapter.id)} className="text-rose-600 hover:bg-rose-50 p-1.5 rounded-md" aria-label="Remove chapter"><Trash2 className="w-4 h-4" /></button>
                            </div>
                          )}
                        </div>
                        {chapter.content && <p className="text-sm text-slate-600 mt-3 whitespace-pre-wrap">{chapter.content}</p>}
                        {chapter.problemUrl && <a href={chapter.problemUrl} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600"><Link2 className="w-3.5 h-3.5" />Problem link</a>}
                        {chapter.youtubeUrl && <a href={chapter.youtubeUrl} target="_blank" rel="noreferrer" className="group mt-3 inline-flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-700 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-rose-300 hover:bg-rose-100 hover:shadow-md"><span className="grid h-8 w-8 place-items-center rounded-lg bg-rose-600 text-white shadow-sm"><Play className="h-4 w-4 fill-current" /></span><span>Watch on YouTube</span><ArrowUpRight className="h-4 w-4 text-rose-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></a>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {isAdmin && (
          <div className="bg-white border border-slate-700/80 rounded-2xl p-5 shadow-lg shadow-black/10 space-y-4">
            <div><h2 className="text-sm font-bold text-slate-900">Create a Concept Course</h2><p className="text-xs text-slate-500 mt-1">Create a course container with an optional YouTube lesson.</p></div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-[1fr_1.4fr_1fr_1fr_auto] items-end">
              <div><label className="block text-xs text-slate-400 mb-1.5">Course title</label><input value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Dynamic Programming" className="w-full px-3.5 py-2.5 text-sm border border-slate-700 rounded-lg bg-slate-900" /></div>
              <div><label className="block text-xs text-slate-400 mb-1.5">Description</label><input value={description} onChange={e => setDescription(e.target.value)} placeholder="What students will learn" className="w-full px-3.5 py-2.5 text-sm border border-slate-700 rounded-lg bg-slate-900" /></div>
              <div><label className="block text-xs text-slate-400 mb-1.5">Video title</label><input value={courseVideoTitle} onChange={e => setCourseVideoTitle(e.target.value)} placeholder="e.g. Introduction to Dynamic Programming" className="w-full px-3.5 py-2.5 text-sm border border-slate-700 rounded-lg bg-slate-900" /></div>
              <div><label className="block text-xs text-slate-400 mb-1.5">Video URL</label><input value={courseVideoUrl} onChange={e => setCourseVideoUrl(e.target.value)} placeholder="YouTube video URL" className="w-full px-3.5 py-2.5 text-sm border border-slate-700 rounded-lg bg-slate-900" /></div>
              <button disabled={!title.trim() || saving} onClick={() => void addSection()} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold disabled:opacity-50"><Plus className="w-4 h-4" />{saving ? 'Adding...' : 'Add Course'}</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};