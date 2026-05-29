import { db } from '../config/firebase.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';
import { shouldReadFromSupabase } from '../config/migrationFlags.js';
import { fetchRowByPrimaryOrFirebase } from '../utils/supabaseFlexibleId.js';

const useSupabaseRead = () => shouldReadFromSupabase('articles') && isSupabaseConfigured;

const transformFirestoreArticle = (doc) => {
  const data = doc.data();
  return {
    id: doc.id,
    title: data.title || '',
    content: data.content || '',
    excerpt: data.excerpt || '',
    imageUrl: data.imageUrl || '',
    category: data.category || 'General',
    author: data.author || 'Mentacare',
    tags: data.tags || [],
    isPublished: data.isPublished ?? false,
    featured: data.featured ?? false,
    views: data.views || 0,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
    publishedAt: data.publishedAt || null,
  };
};

const transformSupabaseArticle = (row) => ({
  id: row.firebase_id || row.id,
  title: row.title || '',
  content: row.content || '',
  excerpt: row.excerpt || '',
  imageUrl: row.imageUrl || row.coverImage || '',
  category: row.category || 'General',
  author: row.author || row.authorName || 'Mentacare',
  tags: row.tags || [],
  isPublished: row.isPublished ?? false,
  featured: row.featured ?? false,
  views: row.views ?? row.viewCount ?? 0,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
  publishedAt: row.publishedAt || null,
});

export const articleRepository = {
  async list({ pageSize, lastDocId, keyword, category, isPublished }) {
    if (!useSupabaseRead()) {
      let query = db.collection('articles').orderBy('createdAt', 'desc');
      if (isPublished !== '' && isPublished !== 'all') {
        query = query.where('isPublished', '==', isPublished === 'true');
      }
      if (category && category !== 'all') {
        query = query.where('category', '==', category);
      }
      if (lastDocId) {
        const lastDoc = await db.collection('articles').doc(lastDocId).get();
        if (lastDoc.exists) query = query.startAfter(lastDoc);
      }
      query = query.limit(Number(pageSize) + 1);
      const snapshot = await query.get();
      let hasMore = false;
      const docs = [...snapshot.docs];
      if (docs.length > Number(pageSize)) {
        hasMore = true;
        docs.pop();
      }
      let articles = docs.map(transformFirestoreArticle);
      if (keyword) {
        const keywordLower = keyword.toLowerCase();
        articles = articles.filter(
          (article) =>
            article.title.toLowerCase().includes(keywordLower) ||
            article.excerpt.toLowerCase().includes(keywordLower) ||
            article.content.toLowerCase().includes(keywordLower)
        );
      }
      return {
        articles,
        hasMore,
        lastDocId: docs.length > 0 ? docs[docs.length - 1].id : null,
        total: articles.length,
      };
    }

    let query = supabase
      .from('articles')
      .select('*')
      .order('createdAt', { ascending: false })
      .limit(Number(pageSize) + 1);

    if (isPublished !== '' && isPublished !== 'all') {
      query = query.eq('isPublished', isPublished === 'true');
    }
    if (category && category !== 'all') {
      query = query.eq('category', category);
    }
    if (lastDocId) {
      const cursorRow = await fetchRowByPrimaryOrFirebase(
        supabase,
        'articles',
        lastDocId,
        'createdAt'
      );
      if (cursorRow?.createdAt) {
        query = query.lt('createdAt', cursorRow.createdAt);
      }
    }

    const { data, error } = await query;
    if (error) throw error;

    const rows = data || [];
    let hasMore = false;
    if (rows.length > Number(pageSize)) {
      hasMore = true;
      rows.pop();
    }
    let articles = rows.map(transformSupabaseArticle);
    if (keyword) {
      const keywordLower = keyword.toLowerCase();
      articles = articles.filter(
        (article) =>
          article.title.toLowerCase().includes(keywordLower) ||
          article.excerpt.toLowerCase().includes(keywordLower) ||
          article.content.toLowerCase().includes(keywordLower)
      );
    }
    return {
      articles,
      hasMore,
      lastDocId: rows.length > 0 ? rows[rows.length - 1].firebase_id || rows[rows.length - 1].id : null,
      total: articles.length,
    };
  },

  async getById(id) {
    if (!useSupabaseRead()) {
      const doc = await db.collection('articles').doc(id).get();
      if (!doc.exists) return null;
      return transformFirestoreArticle(doc);
    }
    const data = await fetchRowByPrimaryOrFirebase(supabase, 'articles', id, '*');
    if (!data) return null;
    return transformSupabaseArticle(data);
  },

  async categories() {
    if (!useSupabaseRead()) {
      const snapshot = await db.collection('articles').select('category').get();
      const categories = new Set();
      snapshot.docs.forEach((doc) => {
        const category = doc.data().category;
        if (category) categories.add(String(category).trim());
      });
      return Array.from(categories).sort();
    }
    const { data, error } = await supabase.from('articles').select('category');
    if (error) throw error;
    const categories = new Set();
    (data || []).forEach((row) => {
      if (row.category) categories.add(String(row.category).trim());
    });
    return Array.from(categories).sort();
  },

  async summary() {
    if (!useSupabaseRead()) {
      const [allSnapshot, publishedSnapshot, draftsSnapshot] = await Promise.all([
        db.collection('articles').get(),
        db.collection('articles').where('isPublished', '==', true).get(),
        db.collection('articles').where('isPublished', '==', false).get(),
      ]);

      let totalViews = 0;
      const viewsByCategory = {};
      allSnapshot.docs.forEach((doc) => {
        const data = doc.data();
        totalViews += data.views || 0;
        const category = data.category || 'General';
        viewsByCategory[category] = (viewsByCategory[category] || 0) + (data.views || 0);
      });
      return {
        totalArticles: allSnapshot.size,
        publishedCount: publishedSnapshot.size,
        draftCount: draftsSnapshot.size,
        viewsTotal: totalViews,
        viewsByCategory,
      };
    }

    const { data, error } = await supabase.from('articles').select('category,views,viewCount,isPublished');
    if (error) throw error;
    const rows = data || [];
    let totalViews = 0;
    let publishedCount = 0;
    let draftCount = 0;
    const viewsByCategory = {};
    rows.forEach((row) => {
      const views = row.views ?? row.viewCount ?? 0;
      totalViews += views;
      if (row.isPublished) publishedCount += 1;
      else draftCount += 1;
      const category = row.category || 'General';
      viewsByCategory[category] = (viewsByCategory[category] || 0) + views;
    });
    return {
      totalArticles: rows.length,
      publishedCount,
      draftCount,
      viewsTotal: totalViews,
      viewsByCategory,
    };
  },
};
