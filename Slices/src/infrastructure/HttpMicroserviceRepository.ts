import type { IProjectRepository } from '../models/ports/IProjectRepository';
import type { Project } from '../models/Project';
import type { Slide } from '../models/Slide';
import { IndexedDbProjectRepository } from './IndexedDbProjectRepository';

function normalizeProject(raw: Project & { createdAt: string | Date }): Project {
  return {
    ...raw,
    createdAt: raw.createdAt instanceof Date ? raw.createdAt : new Date(raw.createdAt),
    slides: Array.isArray(raw.slides) ? raw.slides : [],
  };
}

export class HttpMicroserviceRepository implements IProjectRepository {
  private readonly baseUrl: string;
  private readonly localDb: IndexedDbProjectRepository;
  private slideWrites: Promise<void> = Promise.resolve();

  constructor(baseUrl = 'http://localhost:4000/api/projects') {
    this.baseUrl = baseUrl;
    this.localDb = new IndexedDbProjectRepository();
  }

  private queueSlideWrite(action: () => Promise<void>): Promise<void> {
    const result = this.slideWrites.then(action);
    this.slideWrites = result.catch(() => undefined);
    return result;
  }

  async getProjects(): Promise<Project[]> {
    try {
      const res = await fetch(this.baseUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const rawList = (await res.json()) as Array<Project & { createdAt: string | Date }>;
      const remoteProjects = rawList.map(normalizeProject);

      if (remoteProjects.length === 0) {
        const localProjects = await this.localDb.getProjects();
        if (localProjects.length > 0) {
          for (const proj of localProjects) {
            await this.saveProject(proj);
          }
          return localProjects;
        }
      }

      for (const proj of remoteProjects) {
        await this.localDb.saveProject(proj);
      }

      return remoteProjects;
    } catch {
      return this.localDb.getProjects();
    }
  }

  async getProjectById(id: string): Promise<Project | null> {
    try {
      const res = await fetch(`${this.baseUrl}/${id}`);
      if (res.status === 404) return null;
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const raw = (await res.json()) as Project & { createdAt: string | Date };
      const project = normalizeProject(raw);
      await this.localDb.saveProject(project);
      return project;
    } catch {
      return this.localDb.getProjectById(id);
    }
  }

  async saveProject(project: Project): Promise<void> {
    await this.localDb.saveProject(project);

    const res = await fetch(this.baseUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(project),
    });

    if (!res.ok) {
      throw new Error(`Error al guardar proyecto en backend: HTTP ${res.status}`);
    }
  }

  async deleteProject(id: string): Promise<void> {
    await this.localDb.deleteProject(id);

    const res = await fetch(`${this.baseUrl}/${id}`, {
      method: 'DELETE',
    });

    if (!res.ok && res.status !== 404) {
      throw new Error(`Error al eliminar proyecto en backend: HTTP ${res.status}`);
    }
  }

  async saveSlide(slide: Slide): Promise<void> {
    return this.queueSlideWrite(async () => {
      const project =
        (await this.getProjectById(slide.projectId)) ??
        (await this.localDb.getProjectById(slide.projectId));

      if (!project) throw new Error('Proyecto no encontrado');

      const index = project.slides.findIndex((s) => s.id === slide.id);
      if (index >= 0) project.slides[index] = slide;
      else project.slides.push(slide);

      project.slides.sort((a, b) => a.order - b.order);
      await this.saveProject(project);
    });
  }

  async deleteSlide(slideId: string): Promise<void> {
    return this.queueSlideWrite(async () => {
      const projects = await this.getProjects();
      for (const project of projects) {
        const remaining = project.slides.filter((s) => s.id !== slideId);
        if (remaining.length !== project.slides.length) {
          project.slides = remaining
            .sort((a, b) => a.order - b.order)
            .map((slide, index) => ({ ...slide, order: index + 1 }));
          await this.saveProject(project);
          break;
        }
      }
    });
  }
}