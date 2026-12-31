import { findProjectById, listProjects } from '../services/projectService.js';

export async function getProjects(_req, res, next) {
  try {
    const projects = await listProjects();
    res.json({ data: projects });
  } catch (error) {
    next(error);
  }
}

export async function getProject(req, res, next) {
  try {
    const project = await findProjectById(req.params.id);
    if (!project) {
      return res.status(404).json({
        error: { code: 'PROJECT_NOT_FOUND', message: 'Project not found.' },
      });
    }
    return res.json({ data: project });
  } catch (error) {
    return next(error);
  }
}
