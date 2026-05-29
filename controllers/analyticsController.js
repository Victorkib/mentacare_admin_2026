import asyncHandler from '../middleware/asyncHandler.js';
import { db } from '../config/firebase.js';
import { isSupabaseConfigured, supabase } from '../config/supabase.js';
import { shouldReadFromSupabase } from '../config/migrationFlags.js';

// Cache for analytics data (longer TTLs since these are expensive queries)
const cache = new Map();
const OVERVIEW_TTL = 5 * 60 * 1000; // 5 minutes
const ANALYTICS_TTL = 10 * 60 * 1000; // 10 minutes

// Helper functions
const getCachedData = (key, ttl = ANALYTICS_TTL) => {
  const cached = cache.get(key);
  if (cached && Date.now() - cached.timestamp < ttl) {
    return cached.data;
  }
  return null;
};

const setCachedData = (key, data, ttl = ANALYTICS_TTL) => {
  cache.set(key, { data, timestamp: Date.now() });
};

const useSupabaseAnalyticsRead = () =>
  shouldReadFromSupabase('analytics') && isSupabaseConfigured && Boolean(supabase);

const safeDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

const toTimestamp = (value) => {
  if (!value) return 0;
  if (typeof value?.toMillis === 'function') return value.toMillis();
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

// @desc    Get dashboard overview
// @route   GET /api/analytics/overview
// @access  Private/Admin
const getDashboardOverview = asyncHandler(async (req, res) => {
  const cacheKey = 'analytics_overview';
  const cachedResult = getCachedData(cacheKey, OVERVIEW_TTL);

  if (cachedResult) {
    return res.json({ success: true, data: cachedResult });
  }

  try {
    if (useSupabaseAnalyticsRead()) {
      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekStart = new Date(now.getTime() - now.getDay() * 24 * 60 * 60 * 1000);

      const [usersResult, appointmentsResult, articlesResult, channelsResult, notificationsResult] =
        await Promise.all([
          supabase
            .from('users')
            .select(
              'role,isVerified,isProfileComplete,createdAt,created_at'
            ),
          supabase
            .from('appointments')
            .select('status,scheduledFor'),
          supabase
            .from('articles')
            .select('isPublished,views,viewCount'),
          supabase
            .from('channels')
            .select('lastMessageAt'),
          supabase
            .from('notifications')
            .select('read'),
        ]);

      if (usersResult.error) throw usersResult.error;
      if (appointmentsResult.error) throw appointmentsResult.error;
      if (articlesResult.error) throw articlesResult.error;
      if (channelsResult.error) throw channelsResult.error;
      if (notificationsResult.error) throw notificationsResult.error;

      const users = usersResult.data || [];
      const appointments = appointmentsResult.data || [];
      const articles = articlesResult.data || [];
      const channels = channelsResult.data || [];
      const notifications = notificationsResult.data || [];

      const patients = users.filter((u) => u.role === 'patient');
      const professionals = users.filter((u) => u.role === 'professional');
      const verifiedProfessionals = professionals.filter((u) => u.isVerified);
      const pendingProfessionals = professionals.filter(
        (u) => u.isProfileComplete && !u.isVerified
      );

      const usersWeek = users.filter((u) => {
        const createdAt = safeDate(u.createdAt || u.created_at);
        return createdAt && createdAt >= weekAgo;
      });
      const usersMonth = users.filter((u) => {
        const createdAt = safeDate(u.createdAt || u.created_at);
        return createdAt && createdAt >= monthAgo;
      });

      let appointmentsPending = 0;
      let appointmentsConfirmed = 0;
      let appointmentsCompleted = 0;
      let appointmentsCancelled = 0;
      let todayCount = 0;
      let thisWeekCount = 0;
      appointments.forEach((a) => {
        const status = a.status;
        if (status === 'pending') appointmentsPending++;
        else if (status === 'confirmed') appointmentsConfirmed++;
        else if (status === 'completed') appointmentsCompleted++;
        else if (status === 'cancelled') appointmentsCancelled++;
        const when = safeDate(a.scheduledFor);
        if (!when) return;
        if (when >= todayStart) todayCount++;
        if (when >= weekStart) thisWeekCount++;
      });

      const totalArticleViews = articles.reduce(
        (sum, a) => sum + (a.views ?? a.viewCount ?? 0),
        0
      );
      const publishedArticles = articles.filter((a) => a.isPublished).length;

      const activeConversations = channels.filter(
        (c) => toTimestamp(c.lastMessageAt) >= todayStart.getTime()
      ).length;
      const unreadNotifications = notifications.filter((n) => !n.read).length;

      const result = {
        users: {
          total: users.length,
          patients: patients.length,
          professionals: professionals.length,
          verifiedProfessionals: verifiedProfessionals.length,
          pendingProfessionals: pendingProfessionals.length,
          newThisWeek: usersWeek.length,
          newThisMonth: usersMonth.length,
        },
        appointments: {
          total: appointments.length,
          pending: appointmentsPending,
          confirmed: appointmentsConfirmed,
          completed: appointmentsCompleted,
          cancelled: appointmentsCancelled,
          todayCount,
          thisWeekCount,
        },
        articles: {
          total: articles.length,
          published: publishedArticles,
          drafts: Math.max(0, articles.length - publishedArticles),
          totalViews: totalArticleViews,
        },
        conversations: {
          total: channels.length,
          activeToday: activeConversations,
        },
        notifications: {
          total: notifications.length,
          unread: unreadNotifications,
        },
      };

      setCachedData(cacheKey, result, OVERVIEW_TTL);
      return res.json({ success: true, data: result });
    }

    const now = new Date();
    const weekAgo = new Date(
      now.getTime() - 7 * 24 * 60 * 60 * 1000,
    ).toISOString();
    const monthAgo = new Date(
      now.getTime() - 30 * 24 * 60 * 60 * 1000,
    ).toISOString();
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
    ).toISOString();
    const weekStart = new Date(
      now.getTime() - now.getDay() * 24 * 60 * 60 * 1000,
    ).toISOString();

    // Run parallel queries for performance with error handling
    const results = await Promise.all([
      db
        .collection('users')
        .get()
        .catch((e) => {
          console.error('Error fetching users:', e);
          return null;
        }),
      db
        .collection('users')
        .where('role', '==', 'patient')
        .get()
        .catch((e) => {
          console.error('Error fetching patients:', e);
          return null;
        }),
      db
        .collection('users')
        .where('role', '==', 'professional')
        .get()
        .catch((e) => {
          console.error('Error fetching professionals:', e);
          return null;
        }),
      db
        .collection('users')
        .where('role', '==', 'professional')
        .where('isVerified', '==', true)
        .get()
        .catch((e) => {
          console.error('Error fetching verified professionals:', e);
          return null;
        }),
      db
        .collection('users')
        .where('role', '==', 'professional')
        .where('isProfileComplete', '==', true)
        .where('isVerified', '==', false)
        .get()
        .catch((e) => {
          console.error('Error fetching pending professionals:', e);
          return null;
        }),
      db
        .collection('users')
        .where('createdAt', '>=', weekAgo)
        .get()
        .catch((e) => {
          console.error('Error fetching new users (week):', e);
          return null;
        }),
      db
        .collection('users')
        .where('createdAt', '>=', monthAgo)
        .get()
        .catch((e) => {
          console.error('Error fetching new users (month):', e);
          return null;
        }),
      db
        .collection('appointments')
        .get()
        .catch((e) => {
          console.error('Error fetching appointments:', e);
          return null;
        }),
      db
        .collection('appointments')
        .where('scheduledFor', '>=', todayStart)
        .get()
        .catch((e) => {
          console.error("Error fetching today's appointments:", e);
          return null;
        }),
      db
        .collection('appointments')
        .where('scheduledFor', '>=', weekStart)
        .get()
        .catch((e) => {
          console.error("Error fetching this week's appointments:", e);
          return null;
        }),
      db
        .collection('articles')
        .get()
        .catch((e) => {
          console.error('Error fetching articles:', e);
          return null;
        }),
      db
        .collection('articles')
        .where('isPublished', '==', true)
        .get()
        .catch((e) => {
          console.error('Error fetching published articles:', e);
          return null;
        }),
      db
        .collection('conversations')
        .get()
        .catch((e) => {
          console.error('Error fetching conversations:', e);
          return null;
        }),
      db
        .collection('notifications')
        .get()
        .catch((e) => {
          console.error('Error fetching notifications:', e);
          return null;
        }),
    ]);

    // Destructure with safety checks
    const [
      allUsersSnapshot,
      patientsSnapshot,
      professionalsSnapshot,
      verifiedProfessionalsSnapshot,
      pendingProfessionalsSnapshot,
      newUsersWeekSnapshot,
      newUsersMonthSnapshot,
      allAppointmentsSnapshot,
      todayAppointmentsSnapshot,
      thisWeekAppointmentsSnapshot,
      allArticlesSnapshot,
      publishedArticlesSnapshot,
      conversationsSnapshot,
      notificationsSnapshot,
    ] = results;

    // Helper to safely count and iterate
    const safeForEach = (snapshot, callback) => {
      if (snapshot && snapshot.docs) {
        try {
          snapshot.docs.forEach(callback);
        } catch (error) {
          console.error('Error processing snapshot:', error);
        }
      }
    };

    // Helper to safely get size
    const safeSize = (snapshot) =>
      snapshot && typeof snapshot.size === 'number' ? snapshot.size : 0;

    // Count appointments by status
    let appointmentsPending = 0;
    let appointmentsConfirmed = 0;
    let appointmentsCompleted = 0;
    let appointmentsCancelled = 0;

    safeForEach(allAppointmentsSnapshot, (doc) => {
      const status = doc.data()?.status;
      if (status === 'pending') appointmentsPending++;
      else if (status === 'confirmed') appointmentsConfirmed++;
      else if (status === 'completed') appointmentsCompleted++;
      else if (status === 'cancelled') appointmentsCancelled++;
    });

    // Count active conversations (active today)
    const todayTimestamp = new Date(todayStart).getTime();
    let activeConversations = 0;
    safeForEach(conversationsSnapshot, (doc) => {
      const data = doc.data();
      if (data?.lastMessageAt) {
        const lastMsgTime = data.lastMessageAt.toMillis
          ? data.lastMessageAt.toMillis()
          : new Date(data.lastMessageAt).getTime();
        if (lastMsgTime >= todayTimestamp) activeConversations++;
      }
    });

    // Count unread notifications
    let unreadNotifications = 0;
    safeForEach(notificationsSnapshot, (doc) => {
      if (!doc.data()?.read) unreadNotifications++;
    });

    // Calculate total article views
    let totalArticleViews = 0;
    safeForEach(allArticlesSnapshot, (doc) => {
      totalArticleViews += doc.data()?.views || 0;
    });

    const result = {
      users: {
        total: safeSize(allUsersSnapshot),
        patients: safeSize(patientsSnapshot),
        professionals: safeSize(professionalsSnapshot),
        verifiedProfessionals: safeSize(verifiedProfessionalsSnapshot),
        pendingProfessionals: safeSize(pendingProfessionalsSnapshot),
        newThisWeek: safeSize(newUsersWeekSnapshot),
        newThisMonth: safeSize(newUsersMonthSnapshot),
      },
      appointments: {
        total: safeSize(allAppointmentsSnapshot),
        pending: appointmentsPending,
        confirmed: appointmentsConfirmed,
        completed: appointmentsCompleted,
        cancelled: appointmentsCancelled,
        todayCount: safeSize(todayAppointmentsSnapshot),
        thisWeekCount: safeSize(thisWeekAppointmentsSnapshot),
      },
      articles: {
        total: safeSize(allArticlesSnapshot),
        published: safeSize(publishedArticlesSnapshot),
        drafts: Math.max(
          0,
          safeSize(allArticlesSnapshot) - safeSize(publishedArticlesSnapshot),
        ),
        totalViews: totalArticleViews,
      },
      conversations: {
        total: safeSize(conversationsSnapshot),
        activeToday: activeConversations,
      },
      notifications: {
        total: safeSize(notificationsSnapshot),
        unread: unreadNotifications,
      },
    };

    setCachedData(cacheKey, result, OVERVIEW_TTL);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error fetching dashboard overview:', error);
    // Return partial data instead of total failure
    const partialResult = {
      users: {
        total: 0,
        patients: 0,
        professionals: 0,
        verifiedProfessionals: 0,
        pendingProfessionals: 0,
        newThisWeek: 0,
        newThisMonth: 0,
      },
      appointments: {
        total: 0,
        pending: 0,
        confirmed: 0,
        completed: 0,
        cancelled: 0,
        todayCount: 0,
        thisWeekCount: 0,
      },
      articles: { total: 0, published: 0, drafts: 0, totalViews: 0 },
      conversations: { total: 0, activeToday: 0 },
      notifications: { total: 0, unread: 0 },
      _warning: 'Partial data - some collections may be unavailable',
    };
    res.status(200).json({ success: true, data: partialResult });
  }
});

// @desc    Get user analytics
// @route   GET /api/analytics/users
// @access  Private/Admin
const getUserAnalytics = asyncHandler(async (req, res) => {
  const cacheKey = "analytics_users"
  const cachedResult = getCachedData(cacheKey)

  if (cachedResult) {
    return res.json({ success: true, data: cachedResult })
  }

  try {
    if (useSupabaseAnalyticsRead()) {
      const { data: users, error } = await supabase
        .from('users')
        .select('role,gender,age,isProfileComplete,isVerified,createdAt,created_at,specialization');
      if (error) throw error;

      const rows = users || [];
      const patients = rows.filter((u) => u.role === 'patient');
      const professionals = rows.filter((u) => u.role === 'professional');

      const genderDistribution = { Male: 0, Female: 0, "Prefer not to say": 0, "Not specified": 0 };
      const ageGroups = { "Under 18": 0, "18-29": 0, "30-49": 0, "50-64": 0, "65+": 0, "Not specified": 0 };
      let profileComplete = 0;
      let profileIncomplete = 0;

      patients.forEach((data) => {
        const gender = data.gender || "Not specified";
        genderDistribution[gender] = (genderDistribution[gender] || 0) + 1;
        if (data.age) {
          if (data.age < 18) ageGroups["Under 18"]++;
          else if (data.age < 30) ageGroups["18-29"]++;
          else if (data.age < 50) ageGroups["30-49"]++;
          else if (data.age < 65) ageGroups["50-64"]++;
          else ageGroups["65+"]++;
        } else {
          ageGroups["Not specified"]++;
        }
        if (data.isProfileComplete) profileComplete++;
        else profileIncomplete++;
      });

      const verifiedProfessionals = professionals.filter((p) => p.isVerified).length;
      const unverifiedProfessionals = professionals.length - verifiedProfessionals;

      const registrationTrend = [];
      const now = new Date();
      for (let i = 29; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dateStr = date.toISOString().split("T")[0];
        registrationTrend.push({ date: dateStr, count: 0 });
      }
      rows.forEach((data) => {
        const created = safeDate(data.createdAt || data.created_at);
        if (!created) return;
        const dateStr = created.toISOString().split("T")[0];
        const trendEntry = registrationTrend.find((t) => t.date === dateStr);
        if (trendEntry) trendEntry.count++;
      });

      const specializationMap = {};
      professionals.forEach((data) => {
        const spec = data.specialization || "Other";
        specializationMap[spec] = (specializationMap[spec] || 0) + 1;
      });

      const topSpecializations = Object.entries(specializationMap)
        .map(([specialization, count]) => ({ specialization, count }))
        .sort((a, b) => b.count - a.count);

      const result = {
        totalUsers: rows.length,
        patientCount: patients.length,
        professionalCount: professionals.length,
        genderDistribution,
        ageGroups,
        profileCompletion: { complete: profileComplete, incomplete: profileIncomplete },
        verificationStatus: {
          verified: verifiedProfessionals,
          pending: unverifiedProfessionals,
          unverified: unverifiedProfessionals,
        },
        registrationTrend,
        topSpecializations: topSpecializations.slice(0, 10),
      };

      setCachedData(cacheKey, result);
      return res.json({ success: true, data: result });
    }

    const [patientsSnapshot, professionalsSnapshot] = await Promise.all([
      db.collection("users").where("role", "==", "patient").get().catch((e) => {
        console.error("Error fetching patients for analytics:", e)
        return null
      }),
      db.collection("users").where("role", "==", "professional").get().catch((e) => {
        console.error("Error fetching professionals for analytics:", e)
        return null
      }),
    ])

    // Helper to safely access snapshot
    const safeDocs = (snapshot) => (snapshot && snapshot.docs ? snapshot.docs : [])
    const safeSize = (snapshot) => (snapshot && typeof snapshot.size === "number" ? snapshot.size : 0)

    // Gender distribution
    const genderDistribution = { Male: 0, Female: 0, "Prefer not to say": 0, "Not specified": 0 }
    // Age groups
    const ageGroups = { "Under 18": 0, "18-29": 0, "30-49": 0, "50-64": 0, "65+": 0, "Not specified": 0 }
    // Profile completion
    let profileComplete = 0
    let profileIncomplete = 0

    safeDocs(patientsSnapshot).forEach((doc) => {
      const data = doc.data()
      const gender = data.gender || "Not specified"
      genderDistribution[gender] = (genderDistribution[gender] || 0) + 1

      if (data.age) {
        if (data.age < 18) ageGroups["Under 18"]++
        else if (data.age < 30) ageGroups["18-29"]++
        else if (data.age < 50) ageGroups["30-49"]++
        else if (data.age < 65) ageGroups["50-64"]++
        else ageGroups["65+"]++
      } else {
        ageGroups["Not specified"]++
      }

      if (data.isProfileComplete) profileComplete++
      else profileIncomplete++
    })

    // Verification status
    let verifiedProfessionals = 0
    let unverifiedProfessionals = 0
    safeDocs(professionalsSnapshot).forEach((doc) => {
      if (doc.data().isVerified) verifiedProfessionals++
      else unverifiedProfessionals++
    })

    // Registration trend (last 30 days)
    const registrationTrend = []
    const now = new Date()
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
      const dateStr = date.toISOString().split("T")[0]
      const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).toISOString()
      const dayEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).toISOString()

      registrationTrend.push({ date: dateStr, count: 0 })
    }

    // Count registrations per day
    safeDocs(patientsSnapshot).forEach((doc) => {
      const createdAt = doc.data().createdAt
      if (createdAt) {
        const dateStr = new Date(createdAt).toISOString().split("T")[0]
        const trendEntry = registrationTrend.find((t) => t.date === dateStr)
        if (trendEntry) trendEntry.count++
      }
    })

    safeDocs(professionalsSnapshot).forEach((doc) => {
      const createdAt = doc.data().createdAt
      if (createdAt) {
        const dateStr = new Date(createdAt).toISOString().split("T")[0]
        const trendEntry = registrationTrend.find((t) => t.date === dateStr)
        if (trendEntry) trendEntry.count++
      }
    })

    // Top specializations
    const specializationMap = {}
    safeDocs(professionalsSnapshot).forEach((doc) => {
      const spec = doc.data().specialization || "Other"
      specializationMap[spec] = (specializationMap[spec] || 0) + 1
    })

    const topSpecializations = Object.entries(specializationMap)
      .map(([specialization, count]) => ({ specialization, count }))
      .sort((a, b) => b.count - a.count)

    const result = {
      totalUsers: safeSize(patientsSnapshot) + safeSize(professionalsSnapshot),
      patientCount: safeSize(patientsSnapshot),
      professionalCount: safeSize(professionalsSnapshot),
      genderDistribution,
      ageGroups,
      profileCompletion: { complete: profileComplete, incomplete: profileIncomplete },
      verificationStatus: {
        verified: verifiedProfessionals,
        pending: unverifiedProfessionals,
        unverified: unverifiedProfessionals,
      },
      registrationTrend,
      topSpecializations: topSpecializations.slice(0, 10),
    }

    setCachedData(cacheKey, result)
    res.json({ success: true, data: result })
  } catch (error) {
    console.error("Error fetching user analytics:", error)
    res.status(500).json({
      success: false,
      message: "Failed to fetch user analytics",
      error: error.message,
    })
  }
});

// @desc    Get appointment analytics
// @route   GET /api/analytics/appointments
// @access  Private/Admin
const getAppointmentAnalytics = asyncHandler(async (req, res) => {
  const cacheKey = 'analytics_appointments';
  const cachedResult = getCachedData(cacheKey);

  if (cachedResult) {
    return res.json({ success: true, data: cachedResult });
  }

  try {
    if (useSupabaseAnalyticsRead()) {
      const { data: appointments, error } = await supabase
        .from('appointments')
        .select('status,scheduledFor,professionalId,professionalName');
      if (error) throw error;

      const rows = appointments || [];
      const byStatus = { pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
      const byDayOfWeek = {
        Monday: 0,
        Tuesday: 0,
        Wednesday: 0,
        Thursday: 0,
        Friday: 0,
        Saturday: 0,
        Sunday: 0,
      };
      const byHour = {};
      const professionalMap = {};
      const dateMap = {};
      const now = new Date();
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      let totalInLast30Days = 0;

      rows.forEach((data) => {
        const status = data.status || 'pending';
        byStatus[status] = (byStatus[status] || 0) + 1;
        const scheduledDate = safeDate(data.scheduledFor);
        if (scheduledDate) {
          const dayName = scheduledDate.toLocaleDateString('en-US', {
            weekday: 'long',
          });
          byDayOfWeek[dayName] = (byDayOfWeek[dayName] || 0) + 1;
          const hour = scheduledDate.getHours().toString().padStart(2, '0') + ':00';
          byHour[hour] = (byHour[hour] || 0) + 1;
          if (scheduledDate >= thirtyDaysAgo) {
            const dateStr = scheduledDate.toISOString().split('T')[0];
            dateMap[dateStr] = (dateMap[dateStr] || 0) + 1;
            totalInLast30Days++;
          }
        }
        if (data.professionalId) {
          if (!professionalMap[data.professionalId]) {
            professionalMap[data.professionalId] = {
              name: data.professionalName || 'Unknown',
              completed: 0,
            };
          }
          if (status === 'completed') professionalMap[data.professionalId].completed++;
        }
      });

      const trend = [];
      for (let i = 29; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dateStr = date.toISOString().split('T')[0];
        trend.push({ date: dateStr, count: dateMap[dateStr] || 0 });
      }

      const topProfessionals = Object.entries(professionalMap)
        .map(([professionalId, info]) => ({
          professionalId,
          professionalName: info.name,
          completedCount: info.completed,
        }))
        .sort((a, b) => b.completedCount - a.completedCount)
        .slice(0, 5);

      const total = rows.length;
      const averagePerDay = totalInLast30Days / 30;
      const cancellationRate =
        total > 0 ? ((byStatus.cancelled / total) * 100).toFixed(1) : 0;

      const result = {
        total,
        byStatus,
        byDayOfWeek,
        byHour: Object.entries(byHour)
          .sort(([a], [b]) => a.localeCompare(b))
          .reduce((obj, [k, v]) => ({ ...obj, [k]: v }), {}),
        averagePerDay: Math.round(averagePerDay * 10) / 10,
        trend,
        topProfessionals,
        cancellationRate: parseFloat(cancellationRate),
      };

      setCachedData(cacheKey, result);
      return res.json({ success: true, data: result });
    }

    const appointmentsSnapshot = await db.collection('appointments').get().catch((e) => {
      console.error('Error fetching appointments for analytics:', e)
      return null
    });

    // Helper to safely access snapshot
    const safeDocs = (snapshot) => (snapshot && snapshot.docs ? snapshot.docs : []);
    const safeSize = (snapshot) => (snapshot && typeof snapshot.size === 'number' ? snapshot.size : 0);

    const byStatus = { pending: 0, confirmed: 0, completed: 0, cancelled: 0 };
    const byDayOfWeek = {
      Monday: 0,
      Tuesday: 0,
      Wednesday: 0,
      Thursday: 0,
      Friday: 0,
      Saturday: 0,
      Sunday: 0,
    };
    const byHour = {};
    const professionalMap = {};
    const dateMap = {};
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    let totalInLast30Days = 0;

    safeDocs(appointmentsSnapshot).forEach((doc) => {
      const data = doc.data();
      const status = data.status || 'pending';
      byStatus[status] = (byStatus[status] || 0) + 1;

      if (data.scheduledFor) {
        const scheduledDate = new Date(data.scheduledFor);

        // Day of week
        const dayName = scheduledDate.toLocaleDateString('en-US', {
          weekday: 'long',
        });
        byDayOfWeek[dayName] = (byDayOfWeek[dayName] || 0) + 1;

        // Hour
        const hour =
          scheduledDate.getHours().toString().padStart(2, '0') + ':00';
        byHour[hour] = (byHour[hour] || 0) + 1;

        // Last 30 days trend
        if (scheduledDate >= thirtyDaysAgo) {
          const dateStr = scheduledDate.toISOString().split('T')[0];
          dateMap[dateStr] = (dateMap[dateStr] || 0) + 1;
          totalInLast30Days++;
        }
      }

      // Professional workload
      if (data.professionalId) {
        if (!professionalMap[data.professionalId]) {
          professionalMap[data.professionalId] = {
            name: data.professionalName || 'Unknown',
            completed: 0,
          };
        }
        if (status === 'completed') {
          professionalMap[data.professionalId].completed++;
        }
      }
    });

    // Format trend
    const trend = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      trend.push({ date: dateStr, count: dateMap[dateStr] || 0 });
    }

    // Top professionals
    const topProfessionals = Object.entries(professionalMap)
      .map(([professionalId, info]) => ({
        professionalId,
        professionalName: info.name,
        completedCount: info.completed,
      }))
      .sort((a, b) => b.completedCount - a.completedCount)
      .slice(0, 5);

    const total = safeSize(appointmentsSnapshot);
    const averagePerDay = totalInLast30Days / 30;
    const cancellationRate =
      total > 0 ? ((byStatus.cancelled / total) * 100).toFixed(1) : 0;

    const result = {
      total,
      byStatus,
      byDayOfWeek,
      byHour: Object.entries(byHour)
        .sort(([a], [b]) => a.localeCompare(b))
        .reduce((obj, [k, v]) => ({ ...obj, [k]: v }), {}),
      averagePerDay: Math.round(averagePerDay * 10) / 10,
      trend,
      topProfessionals,
      cancellationRate: parseFloat(cancellationRate),
    };

    setCachedData(cacheKey, result);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error fetching appointment analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch appointment analytics',
      error: error.message,
    });
  }
});

// @desc    Get article analytics
// @route   GET /api/analytics/articles
// @access  Private/Admin
const getArticleAnalytics = asyncHandler(async (req, res) => {
  const cacheKey = 'analytics_articles';
  const cachedResult = getCachedData(cacheKey);

  if (cachedResult) {
    return res.json({ success: true, data: cachedResult });
  }

  try {
    if (useSupabaseAnalyticsRead()) {
      const { data: articles, error } = await supabase
        .from('articles')
        .select('firebase_id,title,views,viewCount,category,isPublished,publishedAt');
      if (error) throw error;

      const rows = articles || [];
      let totalViews = 0;
      const viewsByCategory = {};
      const articlesForTop = [];
      const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
      let recentPublished = 0;

      rows.forEach((data) => {
        const views = data.views ?? data.viewCount ?? 0;
        totalViews += views;
        const category = data.category || 'General';
        viewsByCategory[category] = (viewsByCategory[category] || 0) + views;
        articlesForTop.push({
          id: data.firebase_id || data.id,
          title: data.title || 'Untitled',
          views,
          category,
        });
        const publishedDate = safeDate(data.publishedAt);
        if (data.isPublished && publishedDate && publishedDate >= sevenDaysAgo) {
          recentPublished++;
        }
      });

      const publishedCount = rows.filter((row) => row.isPublished).length;
      const topArticles = articlesForTop.sort((a, b) => b.views - a.views).slice(0, 5);

      const result = {
        totalArticles: rows.length,
        published: publishedCount,
        drafts: rows.length - publishedCount,
        totalViews,
        viewsByCategory,
        topArticles,
        recentPublished,
      };

      setCachedData(cacheKey, result);
      return res.json({ success: true, data: result });
    }

    const [allSnapshot, publishedSnapshot] = await Promise.all([
      db.collection('articles').get().catch((e) => {
        console.error('Error fetching articles for analytics:', e)
        return null
      }),
      db.collection('articles').where('isPublished', '==', true).get().catch((e) => {
        console.error('Error fetching published articles for analytics:', e)
        return null
      }),
    ]);

    // Helper to safely access snapshot
    const safeDocs = (snapshot) => (snapshot && snapshot.docs ? snapshot.docs : []);
    const safeSize = (snapshot) => (snapshot && typeof snapshot.size === 'number' ? snapshot.size : 0);

    let totalViews = 0;
    const viewsByCategory = {};
    const articlesForTop = [];
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    let recentPublished = 0;

    safeDocs(allSnapshot).forEach((doc) => {
      const data = doc.data();
      const views = data.views || 0;
      totalViews += views;

      const category = data.category || 'General';
      viewsByCategory[category] = (viewsByCategory[category] || 0) + views;

      articlesForTop.push({
        id: doc.id,
        title: data.title || 'Untitled',
        views,
        category,
      });

      if (
        data.isPublished &&
        data.publishedAt &&
        new Date(data.publishedAt) >= sevenDaysAgo
      ) {
        recentPublished++;
      }
    });

    const topArticles = articlesForTop
      .sort((a, b) => b.views - a.views)
      .slice(0, 5);

    const result = {
      totalArticles: safeSize(allSnapshot),
      published: safeSize(publishedSnapshot),
      drafts: safeSize(allSnapshot) - safeSize(publishedSnapshot),
      totalViews,
      viewsByCategory,
      topArticles,
      recentPublished,
    };

    setCachedData(cacheKey, result);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error fetching article analytics:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch article analytics',
      error: error.message,
    });
  }
});

// @desc    Get professional workload analytics
// @route   GET /api/analytics/professionals/workload
// @access  Private/Admin
const getProfessionalWorkload = asyncHandler(async (req, res) => {
  const cacheKey = 'analytics_professional_workload';
  const cachedResult = getCachedData(cacheKey);

  if (cachedResult) {
    return res.json({ success: true, data: cachedResult });
  }

  try {
    if (useSupabaseAnalyticsRead()) {
      const [professionalsResult, appointmentsResult] = await Promise.all([
        supabase
          .from('users')
          .select('firebase_id,name,specialization,isVerified,availability')
          .eq('role', 'professional'),
        supabase
          .from('appointments')
          .select('professionalId,status'),
      ]);

      if (professionalsResult.error) throw professionalsResult.error;
      if (appointmentsResult.error) throw appointmentsResult.error;

      const professionalsRows = professionalsResult.data || [];
      const appointmentsRows = appointmentsResult.data || [];

      const appointmentCounts = {};
      appointmentsRows.forEach((data) => {
        const profId = data.professionalId;
        if (!profId) return;
        if (!appointmentCounts[profId]) {
          appointmentCounts[profId] = {
            total: 0,
            pending: 0,
            confirmed: 0,
            completed: 0,
            cancelled: 0,
          };
        }
        appointmentCounts[profId].total++;
        appointmentCounts[profId][data.status || 'pending']++;
      });

      const professionals = professionalsRows.map((data) => {
        const professionalId = data.firebase_id || data.id;
        const counts = appointmentCounts[professionalId] || {
          total: 0,
          pending: 0,
          confirmed: 0,
          completed: 0,
          cancelled: 0,
        };
        let availabilitySlots = 0;
        if (data.availability) {
          Object.values(data.availability).forEach((slots) => {
            if (Array.isArray(slots)) availabilitySlots += slots.length;
          });
        }
        return {
          professionalId,
          name: data.name || 'Unknown',
          specialization: data.specialization || 'General',
          totalAppointments: counts.total,
          pendingAppointments: counts.pending,
          completedAppointments: counts.completed,
          cancelledAppointments: counts.cancelled,
          availabilitySlots,
          isVerified: data.isVerified || false,
        };
      });

      const totalProfessionals = professionals.length;
      const totalAppointments = professionals.reduce(
        (sum, p) => sum + p.totalAppointments,
        0
      );
      const averageAppointmentsPerProfessional =
        totalProfessionals > 0
          ? (totalAppointments / totalProfessionals).toFixed(1)
          : 0;

      const sortedByAppointments = [...professionals].sort(
        (a, b) => b.totalAppointments - a.totalAppointments
      );
      const busiestProfessional = sortedByAppointments[0]
        ? {
            name: sortedByAppointments[0].name,
            count: sortedByAppointments[0].totalAppointments,
          }
        : { name: 'N/A', count: 0 };

      const sortedByAppointmentsAsc = [...professionals].sort(
        (a, b) => a.totalAppointments - b.totalAppointments
      );
      const leastBusyProfessional = sortedByAppointmentsAsc[0]
        ? {
            name: sortedByAppointmentsAsc[0].name,
            count: sortedByAppointmentsAsc[0].totalAppointments,
          }
        : { name: 'N/A', count: 0 };

      const result = {
        professionals,
        summary: {
          totalProfessionals,
          averageAppointmentsPerProfessional: parseFloat(
            averageAppointmentsPerProfessional
          ),
          busiestProfessional,
          leastBusyProfessional,
        },
      };

      setCachedData(cacheKey, result);
      return res.json({ success: true, data: result });
    }

    const [professionalsSnapshot, appointmentsSnapshot] = await Promise.all([
      db.collection('users').where('role', '==', 'professional').get().catch((e) => {
        console.error('Error fetching professionals for workload analytics:', e)
        return null
      }),
      db.collection('appointments').get().catch((e) => {
        console.error('Error fetching appointments for workload analytics:', e)
        return null
      }),
    ]);

    // Helper to safely access snapshot
    const safeDocs = (snapshot) => (snapshot && snapshot.docs ? snapshot.docs : []);

    // Build appointment counts per professional
    const appointmentCounts = {};
    safeDocs(appointmentsSnapshot).forEach((doc) => {
      const data = doc.data();
      const profId = data.professionalId;
      if (!profId) return;

      if (!appointmentCounts[profId]) {
        appointmentCounts[profId] = {
          total: 0,
          pending: 0,
          confirmed: 0,
          completed: 0,
          cancelled: 0,
        };
      }
      appointmentCounts[profId].total++;
      appointmentCounts[profId][data.status || 'pending']++;
    });

    const professionals = safeDocs(professionalsSnapshot).map((doc) => {
      const data = doc.data();
      const counts = appointmentCounts[doc.id] || {
        total: 0,
        pending: 0,
        confirmed: 0,
        completed: 0,
        cancelled: 0,
      };

      // Count availability slots
      let availabilitySlots = 0;
      if (data.availability) {
        Object.values(data.availability).forEach((slots) => {
          if (Array.isArray(slots)) availabilitySlots += slots.length;
        });
      }

      return {
        professionalId: doc.id,
        name: data.name || 'Unknown',
        specialization: data.specialization || 'General',
        totalAppointments: counts.total,
        pendingAppointments: counts.pending,
        completedAppointments: counts.completed,
        cancelledAppointments: counts.cancelled,
        availabilitySlots,
        isVerified: data.isVerified || false,
      };
    });

    // Summary
    const totalProfessionals = professionals.length;
    const totalAppointments = professionals.reduce(
      (sum, p) => sum + p.totalAppointments,
      0,
    );
    const averageAppointmentsPerProfessional =
      totalProfessionals > 0
        ? (totalAppointments / totalProfessionals).toFixed(1)
        : 0;

    const sortedByAppointments = [...professionals].sort(
      (a, b) => b.totalAppointments - a.totalAppointments,
    );
    const busiestProfessional = sortedByAppointments[0]
      ? {
          name: sortedByAppointments[0].name,
          count: sortedByAppointments[0].totalAppointments,
        }
      : { name: 'N/A', count: 0 };

    const sortedByAppointmentsAsc = [...professionals].sort(
      (a, b) => a.totalAppointments - b.totalAppointments,
    );
    const leastBusyProfessional = sortedByAppointmentsAsc[0]
      ? {
          name: sortedByAppointmentsAsc[0].name,
          count: sortedByAppointmentsAsc[0].totalAppointments,
        }
      : { name: 'N/A', count: 0 };

    const result = {
      professionals,
      summary: {
        totalProfessionals,
        averageAppointmentsPerProfessional: parseFloat(
          averageAppointmentsPerProfessional,
        ),
        busiestProfessional,
        leastBusyProfessional,
      },
    };

    setCachedData(cacheKey, result);
    res.json({ success: true, data: result });
  } catch (error) {
    console.error('Error fetching professional workload:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch professional workload',
      error: error.message,
    });
  }
});

// @desc    Get revenue metrics (placeholder)
// @route   GET /api/analytics/revenue
// @access  Private/Admin
const getRevenueMetrics = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      totalRevenue: 0,
      revenuePerSession: 0,
      note: 'Revenue tracking not implemented in mobile app. Add payment integration to enable this feature.',
    },
  });
});

export {
  getDashboardOverview,
  getUserAnalytics,
  getAppointmentAnalytics,
  getArticleAnalytics,
  getProfessionalWorkload,
  getRevenueMetrics,
};
