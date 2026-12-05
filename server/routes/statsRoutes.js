const express = require('express');
const AuditLog = require('../models/AuditLog');
const Department = require('../models/Department');
const Inquiry = require('../models/Inquiry');
const Token = require('../models/Token');
const Payment = require('../models/Payment');
const { protect, requireDepartmentAccess } = require('../middleware/auth');

const router = express.Router();

const HOUR_BUCKETS = [
  { hour: 10, label: '10 AM', range: '10 AM – 11 AM' },
  { hour: 11, label: '11 AM', range: '11 AM – 12 PM' },
  { hour: 12, label: '12 PM', range: '12 PM – 1 PM' },
  { hour: 13, label: '1 PM', range: '1 PM – 2 PM' },
  { hour: 14, label: '2 PM', range: '2 PM – 3 PM' },
  { hour: 15, label: '3 PM', range: '3 PM – 4 PM' },
  { hour: 16, label: '4 PM', range: '4 PM – 5 PM' }
];

function getLocalTzOffsetString(date = new Date()) {
  const offsetMins = -date.getTimezoneOffset();
  const sign = offsetMins >= 0 ? '+' : '-';
  const abs = Math.abs(offsetMins);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `${sign}${hh}:${mm}`;
}

// GET /api/statistics/analytics - Return live daily throughput, wait times, hourly chart & counter efficiency
router.get(
  '/statistics/analytics',
  protect,
  requireDepartmentAccess((req) => req.query.department || req.user?.department || 'citizenship'),
  async (req, res) => {
    try {
      const departmentCode = req.query.department || req.user?.department || 'citizenship';
      const startOfToday = new Date();
      startOfToday.setHours(0, 0, 0, 0);
      const endOfToday = new Date(startOfToday);
      endOfToday.setDate(endOfToday.getDate() + 1);
      const tzOffset = getLocalTzOffsetString(startOfToday);

      const [dept, aggResult, pendingQueries, answeredQueries, paidOnlineAgg] = await Promise.all([
        Department.findOne({ code: departmentCode }),
        Token.aggregate([
          {
            $match: {
              departmentCode,
              $or: [
                { createdAt: { $gte: startOfToday, $lt: endOfToday } },
                { issuedAt: { $gte: startOfToday, $lt: endOfToday } },
                { completedAt: { $gte: startOfToday, $lt: endOfToday } }
              ]
            }
          },
          {
            $facet: {
              summary: [
                {
                  $project: {
                    status: 1,
                    source: { $ifNull: ['$source', 'WALK_IN'] },
                    waitMins: {
                      $cond: [
                        { $ne: ['$waitTimeSeconds', null] },
                        { $max: [0, { $divide: ['$waitTimeSeconds', 60] }] },
                        {
                          $cond: [
                            { $and: [{ $ne: ['$calledAt', null] }, { $ne: ['$issuedAt', null] }] },
                            { $max: [0, { $divide: [{ $subtract: ['$calledAt', '$issuedAt'] }, 60000] }] },
                            null
                          ]
                        }
                      ]
                    },
                    serviceMins: {
                      $cond: [
                        {
                          $and: [
                            { $eq: ['$status', 'COMPLETED'] },
                            { $ne: ['$completedAt', null] },
                            { $ne: ['$calledAt', null] }
                          ]
                        },
                        { $max: [0, { $divide: [{ $subtract: ['$completedAt', '$calledAt'] }, 60000] }] },
                        null
                      ]
                    }
                  }
                },
                {
                  $group: {
                    _id: null,
                    completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
                    skipped: { $sum: { $cond: [{ $eq: ['$status', 'SKIPPED'] }, 1, 0] } },
                    cancelled: { $sum: { $cond: [{ $eq: ['$status', 'CANCELLED'] }, 1, 0] } },
                    expired: { $sum: { $cond: [{ $eq: ['$status', 'EXPIRED'] }, 1, 0] } },
                    onlineCount: { $sum: { $cond: [{ $eq: ['$source', 'ONLINE'] }, 1, 0] } },
                    walkInCount: { $sum: { $cond: [{ $ne: ['$source', 'ONLINE'] }, 1, 0] } },
                    avgWaitMinutes: { $avg: '$waitMins' },
                    avgServiceMinutes: { $avg: '$serviceMins' }
                  }
                }
              ],
              hourly: [
                {
                  $project: {
                    hour: {
                      $hour: {
                        date: { $ifNull: ['$issuedAt', '$createdAt'] },
                        timezone: tzOffset
                      }
                    }
                  }
                },
                { $match: { hour: { $gte: 10, $lte: 16 } } },
                { $group: { _id: '$hour', count: { $sum: 1 } } }
              ],
              byCounter: [
                {
                  $match: {
                    counterServedAt: { $ne: null },
                    status: { $in: ['COMPLETED', 'SKIPPED'] }
                  }
                },
                {
                  $project: {
                    counterServedAt: 1,
                    status: 1,
                    serviceMins: {
                      $cond: [
                        {
                          $and: [
                            { $eq: ['$status', 'COMPLETED'] },
                            { $ne: ['$completedAt', null] },
                            { $ne: ['$calledAt', null] }
                          ]
                        },
                        { $max: [0, { $divide: [{ $subtract: ['$completedAt', '$calledAt'] }, 60000] }] },
                        null
                      ]
                    }
                  }
                },
                {
                  $group: {
                    _id: '$counterServedAt',
                    completed: { $sum: { $cond: [{ $eq: ['$status', 'COMPLETED'] }, 1, 0] } },
                    skipped: { $sum: { $cond: [{ $eq: ['$status', 'SKIPPED'] }, 1, 0] } },
                    avgServiceMins: { $avg: '$serviceMins' }
                  }
                }
              ]
            }
          }
        ]),
        Inquiry.countDocuments({ departmentCode, status: 'PENDING' }),
        Inquiry.countDocuments({ departmentCode, status: 'ANSWERED' }),
        Payment.aggregate([
          {
            $match: {
              departmentCode,
              status: 'PAID',
              verifiedAt: { $gte: startOfToday, $lt: endOfToday }
            }
          },
          {
            $group: {
              _id: null,
              totalAmount: { $sum: '$amountNpr' },
              count: { $sum: 1 }
            }
          }
        ])
      ]);

      const facet = aggResult?.[0] || {};
      const summary = facet.summary?.[0] || {
        completed: 0,
        skipped: 0,
        avgWaitMinutes: null,
        avgServiceMinutes: null
      };

      const totalCompletedToday = summary.completed || 0;
      const totalSkippedToday = summary.skipped || 0;
      const resolvedCount = totalCompletedToday + totalSkippedToday;
      const clearanceRate = resolvedCount > 0
        ? Number(((totalCompletedToday / resolvedCount) * 100).toFixed(1))
        : null;
      const avgWaitMinutes = summary.avgWaitMinutes != null
        ? Number(summary.avgWaitMinutes.toFixed(1))
        : null;
      const avgServiceMinutes = summary.avgServiceMinutes != null
        ? Number(summary.avgServiceMinutes.toFixed(1))
        : null;

      const hourCountMap = new Map((facet.hourly || []).map((h) => [h._id, h.count]));
      const rawHourly = HOUR_BUCKETS.map((b) => ({
        ...b,
        val: hourCountMap.get(b.hour) || 0
      }));
      const maxHourlyVal = Math.max(...rawHourly.map((b) => b.val), 0);
      const peakBucket = maxHourlyVal > 0 ? rawHourly.find((b) => b.val === maxHourlyVal) : null;

      const hourlyVolume = rawHourly.map((b) => ({
        label: b.label,
        val: b.val,
        height: maxHourlyVal === 0 || b.val === 0 ? '0%' : `${Math.max(10, Math.round((b.val / maxHourlyVal) * 100))}%`,
        peak: maxHourlyVal > 0 && b.val === maxHourlyVal
      }));

      const counterMap = new Map((facet.byCounter || []).map((c) => [c._id, c]));
      const counters = (dept?.counters || []).map((c) => {
        const plain = c.toObject ? c.toObject() : { ...c };
        const stats = counterMap.get(plain.counterNumber);
        const completed = stats?.completed || 0;
        const skipped = stats?.skipped || 0;
        const totalHandled = completed + skipped;
        const avgMins = stats?.avgServiceMins != null
          ? `${Number(stats.avgServiceMins.toFixed(1))} mins`
          : '—';
        const efficiency = totalHandled > 0
          ? `${Math.round((completed / totalHandled) * 100)}%`
          : '—';

        return {
          ...plain,
          tokensHandled: completed,
          skippedCount: skipped,
          avgMins,
          efficiency
        };
      });

      const paidSummary = paidOnlineAgg?.[0] || { totalAmount: 0, count: 0 };

      res.json({
        departmentCode,
        totalServedToday: totalCompletedToday,
        totalCompletedToday,
        totalSkippedToday,
        totalCancelledToday: summary.cancelled || 0,
        totalExpiredToday: summary.expired || 0,
        onlineCount: summary.onlineCount || 0,
        walkInCount: summary.walkInCount || 0,
        paidCountToday: paidSummary.count || 0,
        paidTotalNprToday: paidSummary.totalAmount || 0,
        avgWaitMinutes,
        avgServiceMinutes,
        targetServiceMinutes: dept?.estimatedWaitMinutesPerPerson || 4,
        clearanceRate,
        peakHourLabel: peakBucket ? peakBucket.range : null,
        hourlyVolume,
        counters,
        inquiries: { pending: pendingQueries, answered: answeredQueries }
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// GET /api/audit-logs - Retrieve timestamped activity records
router.get('/audit-logs', protect, async (req, res) => {
  try {
    const filter = {};
    if (req.user?.role !== 'SUPERVISOR') {
      if (req.query.department && req.query.department !== req.user?.department) {
        return res.status(403).json({ error: 'You are not authorized to view audit logs for this division.' });
      }
      filter.departmentCode = req.user?.department;
    } else if (req.query.department) {
      filter.departmentCode = req.query.department;
    }
    const logs = await AuditLog.find(filter).sort({ createdAt: -1 }).limit(35);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
