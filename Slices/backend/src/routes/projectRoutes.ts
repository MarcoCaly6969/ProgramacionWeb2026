import { Router, Request, Response } from 'express';
import { ProjectModel } from '../models/ProjectModel';

const router = Router();

router.get('/', async (_req: Request, res: Response) => {
  try {
    const projects = await ProjectModel.find().sort({ createdAt: -1 });
    res.json(projects);
  } catch (error) {
    res.status(500).json({ error: 'Error al listar proyectos', details: String(error) });
  }
});

router.get('/:id', async (req: Request, res: Response) => {
  try {
    const project = await ProjectModel.findById(req.params.id);
    if (!project) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    res.json(project);
  } catch (error) {
    res.status(500).json({ error: 'Error al buscar proyecto', details: String(error) });
  }
});

router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      id,
      name,
      author = '',
      topic = '',
      slides = [],
      createdAt,
    } = req.body as {
      id?: string;
      name?: string;
      author?: string;
      topic?: string;
      slides?: unknown[];
      createdAt?: string;
    };

    if (!id || !name) {
      return res.status(400).json({ error: 'Los campos "id" y "name" son obligatorios' });
    }

    const saved = await ProjectModel.findByIdAndUpdate(
      id,
      {
        _id: id,
        name,
        author,
        topic,
        slides,
        createdAt: createdAt ?? new Date().toISOString(),
      },
      { new: true, upsert: true, runValidators: true }
    );

    res.status(201).json(saved);
  } catch (error) {
    res.status(400).json({ error: 'Error al guardar proyecto', details: String(error) });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const deleted = await ProjectModel.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ error: 'Proyecto no encontrado' });
    }
    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar proyecto', details: String(error) });
  }
});

export default router;