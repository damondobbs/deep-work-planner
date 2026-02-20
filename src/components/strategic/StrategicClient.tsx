'use client';

import { useState } from 'react';
import {
  createInitiative,
  updateInitiative,
  deleteInitiative,
  createProject,
  updateProject,
  deleteProject,
  createTask,
  deleteTask,
} from '@/actions/strategic';
import { Plus, ChevronDown, ChevronRight, Trash2, Pause, Play } from 'lucide-react';
import type { Initiative, Project, Task } from '@/db/schema';

interface StrategicClientProps {
  initialInitiatives: Initiative[];
  initialProjects: Project[];
}

export function StrategicClient({
  initialInitiatives,
  initialProjects,
}: StrategicClientProps) {
  const [initiatives, setInitiatives] = useState<Initiative[]>(initialInitiatives);
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [expandedInitiatives, setExpandedInitiatives] = useState<Set<string>>(new Set());
  const [expandedProjects, setExpandedProjects] = useState<Set<string>>(new Set());
  const [newInitiativeName, setNewInitiativeName] = useState('');
  const [newProjectName, setNewProjectName] = useState('');
  const [newTaskName, setNewTaskName] = useState('');
  const [selectedInitiative, setSelectedInitiative] = useState<string | null>(null);
  const [selectedProject, setSelectedProject] = useState<string | null>(null);

  const activeInitiatives = initiatives.filter((i) => i.status === 'active');
  const canAddInitiative = activeInitiatives.length < 3;

  const toggleInitiative = (id: string) => {
    const newExpanded = new Set(expandedInitiatives);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedInitiatives(newExpanded);
  };

  const toggleProject = (id: string) => {
    const newExpanded = new Set(expandedProjects);
    if (newExpanded.has(id)) {
      newExpanded.delete(id);
    } else {
      newExpanded.add(id);
    }
    setExpandedProjects(newExpanded);
  };

  const handleAddInitiative = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInitiativeName.trim() || !canAddInitiative) return;

    const initiative = await createInitiative(newInitiativeName.trim());
    setInitiatives([...initiatives, initiative]);
    setNewInitiativeName('');
  };

  const handleAddProject = async (e: React.FormEvent, initiativeId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!newProjectName.trim()) return;

    const project = await createProject(newProjectName.trim(), initiativeId);
    setProjects([...projects, project]);
    setNewProjectName('');
    setSelectedInitiative(null);
  };

  const handleAddTask = async (e: React.FormEvent, projectId: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!newTaskName.trim()) return;

    const task = await createTask(newTaskName.trim(), projectId, 'deep');
    setTasks([...tasks, task]);
    setNewTaskName('');
    setSelectedProject(null);
  };

  const handlePauseInitiative = async (id: string) => {
    await updateInitiative(id, { status: 'paused' });
    setInitiatives(
      initiatives.map((i) => (i.id === id ? { ...i, status: 'paused' } : i))
    );
  };

  const handleResumeInitiative = async (id: string) => {
    if (activeInitiatives.length >= 3) return;
    await updateInitiative(id, { status: 'active' });
    setInitiatives(
      initiatives.map((i) => (i.id === id ? { ...i, status: 'active' } : i))
    );
  };

  const handleDeleteInitiative = async (id: string) => {
    await deleteInitiative(id);
    setInitiatives(initiatives.filter((i) => i.id !== id));
    setProjects(projects.filter((p) => p.initiativeId !== id));
  };

  const handleDeleteProject = async (id: string) => {
    await deleteProject(id);
    setProjects(projects.filter((p) => p.id !== id));
  };

  const handleDeleteTask = async (id: string) => {
    await deleteTask(id);
    setTasks(tasks.filter((t) => t.id !== id));
  };

  const handleProjectStatus = async (id: string, status: Project['status']) => {
    await updateProject(id, { status });
    setProjects(
      projects.map((p) => (p.id === id ? { ...p, status } : p))
    );
  };

  const getProjectsForInitiative = (initiativeId: string) =>
    projects.filter((p) => p.initiativeId === initiativeId);

  const getTasksForProject = (projectId: string) =>
    tasks.filter((t) => t.projectId === projectId);

  return (
    <div className="min-h-screen pb-24">
      <div className="max-w-4xl mx-auto p-6">
        {/* Header */}
        <header className="mb-6">
          <h1 className="text-3xl font-serif mb-1">Strategic Studio</h1>
          <p className="text-stone-500">Manage your initiatives, projects, and tasks</p>
        </header>

        {/* Constraint warning */}
        {!canAddInitiative && (
          <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-sm">
            You have 3 active initiatives. Pause or complete one to add another.
          </div>
        )}

        {/* Add initiative */}
        <form onSubmit={handleAddInitiative} className="mb-8">
          <div className="flex gap-2">
            <input
              type="text"
              value={newInitiativeName}
              onChange={(e) => setNewInitiativeName(e.target.value)}
              placeholder="New initiative (max 3 active)..."
              className="flex-1 px-4 py-2 border border-stone-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-stone-300"
              disabled={!canAddInitiative}
            />
            <button
              type="submit"
              disabled={!newInitiativeName.trim() || !canAddInitiative}
              className="px-4 py-2 bg-stone-800 text-white rounded-lg hover:bg-stone-700 transition disabled:opacity-50"
            >
              <Plus size={20} />
            </button>
          </div>
        </form>

        {/* Initiatives list */}
        <div className="space-y-4">
          {initiatives.map((initiative) => {
            const isExpanded = expandedInitiatives.has(initiative.id);
            const initiativeProjects = getProjectsForInitiative(initiative.id);

            return (
              <div
                key={initiative.id}
                className="bg-white rounded-lg border border-stone-200 overflow-hidden"
              >
                {/* Initiative header */}
                <div
                  className="flex items-center gap-3 p-4 cursor-pointer hover:bg-stone-50"
                  onClick={() => toggleInitiative(initiative.id)}
                >
                  <button className="text-stone-400">
                    {isExpanded ? (
                      <ChevronDown size={20} />
                    ) : (
                      <ChevronRight size={20} />
                    )}
                  </button>
                  <div className="flex-1">
                    <h3 className="font-medium">{initiative.name}</h3>
                    <p className="text-sm text-stone-400">
                      {initiativeProjects.length} projects
                    </p>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs rounded-full ${
                      initiative.status === 'active'
                        ? 'bg-emerald-100 text-emerald-700'
                        : initiative.status === 'paused'
                        ? 'bg-amber-100 text-amber-700'
                        : 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {initiative.status}
                  </span>
                  <div className="flex gap-1">
                    {initiative.status === 'active' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePauseInitiative(initiative.id);
                        }}
                        className="p-1.5 text-stone-400 hover:text-stone-600 hover:bg-stone-100 rounded"
                        title="Pause"
                      >
                        <Pause size={16} />
                      </button>
                    )}
                    {initiative.status === 'paused' && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleResumeInitiative(initiative.id);
                        }}
                        className="p-1.5 text-stone-400 hover:text-stone-600 hover:bg-stone-100 rounded"
                        title="Resume"
                      >
                        <Play size={16} />
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteInitiative(initiative.id);
                      }}
                      className="p-1.5 text-stone-400 hover:text-red-500 hover:bg-red-50 rounded"
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Expanded content */}
                {isExpanded && (
                  <div className="border-t border-stone-100 p-4 bg-stone-50">
                    {/* Add project */}
                    {selectedInitiative === initiative.id ? (
                      <form
                        onSubmit={(e) => handleAddProject(e, initiative.id)}
                        className="mb-4"
                      >
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={newProjectName}
                            onChange={(e) => setNewProjectName(e.target.value)}
                            placeholder="New project..."
                            className="flex-1 px-3 py-1.5 text-sm border border-stone-200 rounded focus:outline-none focus:ring-2 focus:ring-stone-300"
                            autoFocus
                          />
                          <button
                            type="submit"
                            className="px-3 py-1.5 text-sm bg-stone-800 text-white rounded hover:bg-stone-700"
                          >
                            Add
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedInitiative(null)}
                            className="px-3 py-1.5 text-sm text-stone-500 hover:text-stone-700"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <button
                        onClick={() => setSelectedInitiative(initiative.id)}
                        className="mb-4 flex items-center gap-1 text-sm text-stone-500 hover:text-stone-700"
                      >
                        <Plus size={16} />
                        Add project
                      </button>
                    )}

                    {/* Projects list */}
                    {initiativeProjects.map((project) => {
                      const isProjectExpanded = expandedProjects.has(project.id);
                      const projectTasks = getTasksForProject(project.id);

                      return (
                        <div
                          key={project.id}
                          className="mb-2 bg-white rounded border border-stone-200"
                        >
                          <div
                            className="flex items-center gap-2 p-3 cursor-pointer hover:bg-stone-50"
                            onClick={() => toggleProject(project.id)}
                          >
                            <button className="text-stone-400">
                              {isProjectExpanded ? (
                                <ChevronDown size={16} />
                              ) : (
                                <ChevronRight size={16} />
                              )}
                            </button>
                            <span className="flex-1 text-sm">{project.name}</span>
                            <span
                              className={`px-2 py-0.5 text-xs rounded ${
                                project.status === 'on-desk'
                                  ? 'bg-blue-100 text-blue-700'
                                  : project.status === 'backlog'
                                  ? 'bg-gray-100 text-gray-600'
                                  : 'bg-emerald-100 text-emerald-700'
                              }`}
                            >
                              {project.status}
                            </span>
                            <select
                              value={project.status}
                              onChange={(e) =>
                                handleProjectStatus(
                                  project.id,
                                  e.target.value as Project['status']
                                )
                              }
                              onClick={(e) => e.stopPropagation()}
                              className="text-xs border-0 bg-transparent cursor-pointer"
                            >
                              <option value="backlog">Backlog</option>
                              <option value="on-desk">On Desk</option>
                              <option value="completed">Completed</option>
                            </select>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteProject(project.id);
                              }}
                              className="p-1 text-stone-300 hover:text-red-500"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>

                          {isProjectExpanded && (
                            <div className="border-t border-stone-100 p-3 bg-stone-50">
                              {/* Add task */}
                              {selectedProject === project.id ? (
                                <form
                                  onSubmit={(e) => handleAddTask(e, project.id)}
                                  className="mb-2"
                                >
                                  <div className="flex gap-2">
                                    <input
                                      type="text"
                                      value={newTaskName}
                                      onChange={(e) => setNewTaskName(e.target.value)}
                                      placeholder="New task..."
                                      className="flex-1 px-2 py-1 text-sm border border-stone-200 rounded focus:outline-none"
                                      autoFocus
                                    />
                                    <button
                                      type="submit"
                                      className="px-2 py-1 text-xs bg-stone-800 text-white rounded"
                                    >
                                      Add
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedProject(null)}
                                      className="px-2 py-1 text-xs text-stone-500"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </form>
                              ) : (
                                <button
                                  onClick={() => setSelectedProject(project.id)}
                                  className="mb-2 flex items-center gap-1 text-xs text-stone-400 hover:text-stone-600"
                                >
                                  <Plus size={14} />
                                  Add task
                                </button>
                              )}

                              {/* Tasks */}
                              {projectTasks.length > 0 && (
                                <ul className="space-y-1">
                                  {projectTasks.map((task) => (
                                    <li
                                      key={task.id}
                                      className="flex items-center gap-2 px-2 py-1 bg-white rounded text-sm"
                                    >
                                      <span
                                        className={`w-2 h-2 rounded-full ${
                                          task.type === 'deep'
                                            ? 'bg-slate-500'
                                            : 'bg-amber-500'
                                        }`}
                                      />
                                      <span className="flex-1">{task.name}</span>
                                      <button
                                        onClick={() => handleDeleteTask(task.id)}
                                        className="p-1 text-stone-300 hover:text-red-500"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </li>
                                  ))}
                                </ul>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {initiatives.length === 0 && (
          <div className="text-center py-12 text-stone-400">
            <p>No initiatives yet. Add your first one above.</p>
            <p className="text-sm mt-2">
              Initiatives are your top-level goals (max 3 active).
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
