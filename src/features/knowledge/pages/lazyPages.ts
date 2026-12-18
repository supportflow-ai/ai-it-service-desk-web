import { lazy } from 'react';

export const KnowledgeAdminPage = lazy(() => import('./KnowledgeAdminPage').then(module => ({ default: module.KnowledgeAdminPage })));
export const NewArticlePage = lazy(() => import('./NewArticlePage').then(module => ({ default: module.NewArticlePage })));
export const EditArticlePage = lazy(() => import('./EditArticlePage').then(module => ({ default: module.EditArticlePage })));
export const ArticleDetailPage = lazy(() => import('./ArticleDetailPage').then(module => ({ default: module.ArticleDetailPage })));
export const KnowledgeSearchPage = lazy(() => import('./KnowledgeSearchPage').then(module => ({ default: module.KnowledgeSearchPage })));
export const PublishedArticlePage = lazy(() => import('./PublishedArticlePage').then(module => ({ default: module.PublishedArticlePage })));
