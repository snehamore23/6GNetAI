/**
 * Rule-Based Network Insights Service for 6GNetAI.
 *
 * Synthesizes actual backend metrics, weighted health score, confirmed
 * Isolation Forest anomaly status, historical performance analytics, and
 * anomaly history into structured, human-readable explanations and actions.
 *
 * NOTE: This is a deterministic rule-based assistant — NOT a generative AI or LLM.
 */

const HEALTH_CATEGORY_EXPLANATIONS = {
  Excellent:
    'The network is performing cleanly across throughput, delay, packet loss, and capacity utilization.',
  Good:
    'Overall network health is solid with only minor performance dips worth keeping an eye on.',
  Fair:
    'Network performance is showing moderate stress across one or more metrics that may impact user experience.',
  Poor:
    'Network health is significantly degraded and requires prompt investigation to restore stability.',
}

const METRIC_FRIENDLY_NAMES = {
  downloadSpeed: 'Download speed',
  uploadSpeed: 'Upload speed',
  latency: 'Latency',
  packetLoss: 'Packet loss',
  bandwidthUsage: 'Bandwidth usage',
}

function normalizeSeverity(severity) {
  const lower = String(severity || '').toLowerCase()
  if (lower === 'critical') return 'Critical'
  if (lower === 'warning') return 'Warning'
  return 'Info'
}

function pctDiff(current, average) {
  if (!Number.isFinite(average) || average === 0) return null
  return Number((((current - average) / average) * 100).toFixed(1))
}

function buildHealthExplanation(health) {
  const baseText =
    HEALTH_CATEGORY_EXPLANATIONS[health.healthCategory] ??
    'Network health was evaluated from the latest available metrics.'

  const weakest = Object.entries(health.metricScores || {})
    .filter(([, score]) => score < 75)
    .sort((a, b) => a[1] - b[1])
    .map(([key, score]) => `${METRIC_FRIENDLY_NAMES[key] || key} (${score}/100)`)

  if (weakest.length === 0) {
    return `${baseText} All five weighted metrics scored 75/100 or higher.`
  }

  return `${baseText} Primary factors pulling the score down: ${weakest.join(', ')}.`
}

function buildAnomalyInsights(anomalyDetected, anomalyStats) {
  const totalHistoricalAnomalies = anomalyStats?.anomaliesDetected ?? null
  const anomalyRate = anomalyStats?.anomalyPercentage ?? null

  if (anomalyDetected === true) {
    return {
      status: 'confirmed_anomaly',
      severity: 'Critical',
      anomalyDetected: true,
      summary:
        'The Isolation Forest model confirmed an anomalous network pattern in the latest reading.',
      totalHistoricalAnomalies,
      anomalyRate,
    }
  }

  if (anomalyDetected === false) {
    return {
      status: 'normal',
      severity: 'Info',
      anomalyDetected: false,
      summary:
        'The Isolation Forest model evaluated the latest reading as Normal (no anomaly confirmed).',
      totalHistoricalAnomalies,
      anomalyRate,
    }
  }

  return {
    status: 'unavailable',
    severity: 'Warning',
    anomalyDetected: null,
    summary:
      'Anomaly detection is currently unavailable. No anomaly status was inferred from metric scores.',
    totalHistoricalAnomalies,
    anomalyRate,
  }
}

function buildPerformanceInsights(metrics, analytics) {
  const insights = []

  // Current metric threshold observations
  if (metrics.latency >= 35) {
    insights.push({
      id: 'perf-latency-critical',
      metric: 'Latency',
      severity: 'Critical',
      message: `Latency is critically high at ${metrics.latency} ms (threshold: 35 ms).`,
    })
  } else if (metrics.latency >= 20) {
    insights.push({
      id: 'perf-latency-warning',
      metric: 'Latency',
      severity: 'Warning',
      message: `Latency is elevated at ${metrics.latency} ms (threshold: 20 ms).`,
    })
  }

  if (metrics.packetLoss >= 3) {
    insights.push({
      id: 'perf-loss-critical',
      metric: 'Packet Loss',
      severity: 'Critical',
      message: `Packet loss is severe at ${metrics.packetLoss}% (threshold: 3%).`,
    })
  } else if (metrics.packetLoss >= 1) {
    insights.push({
      id: 'perf-loss-warning',
      metric: 'Packet Loss',
      severity: 'Warning',
      message: `Packet loss is above normal at ${metrics.packetLoss}% (threshold: 1%).`,
    })
  }

  if (metrics.bandwidthUsage >= 90) {
    insights.push({
      id: 'perf-bw-critical',
      metric: 'Bandwidth Usage',
      severity: 'Critical',
      message: `Bandwidth is nearing saturation at ${metrics.bandwidthUsage}% (threshold: 90%).`,
    })
  } else if (metrics.bandwidthUsage >= 80) {
    insights.push({
      id: 'perf-bw-warning',
      metric: 'Bandwidth Usage',
      severity: 'Warning',
      message: `Bandwidth utilization is high at ${metrics.bandwidthUsage}% (threshold: 80%).`,
    })
  }

  if (metrics.downloadSpeed < 450) {
    insights.push({
      id: 'perf-dl-critical',
      metric: 'Download Speed',
      severity: 'Critical',
      message: `Download speed is critically low at ${metrics.downloadSpeed} Mbps.`,
    })
  } else if (metrics.downloadSpeed < 650) {
    insights.push({
      id: 'perf-dl-warning',
      metric: 'Download Speed',
      severity: 'Warning',
      message: `Download speed is below optimal at ${metrics.downloadSpeed} Mbps.`,
    })
  }

  if (metrics.uploadSpeed < 170) {
    insights.push({
      id: 'perf-ul-critical',
      metric: 'Upload Speed',
      severity: 'Critical',
      message: `Upload speed is critically low at ${metrics.uploadSpeed} Mbps.`,
    })
  } else if (metrics.uploadSpeed < 260) {
    insights.push({
      id: 'perf-ul-warning',
      metric: 'Upload Speed',
      severity: 'Warning',
      message: `Upload speed is reduced at ${metrics.uploadSpeed} Mbps.`,
    })
  }

  // Historical baseline comparison (only when analytics is available with >= 2 readings)
  if (!analytics) {
    insights.push({
      id: 'history-unavailable',
      metric: 'Historical Baseline',
      severity: 'Info',
      message: 'Historical network analytics are currently unavailable for baseline comparison.',
    })
  } else if (analytics.totalReadings >= 2 && analytics.averages) {
    const avg = analytics.averages
    const dlDelta = pctDiff(metrics.downloadSpeed, avg.downloadSpeed)
    const latDelta = Number((metrics.latency - avg.latency).toFixed(2))
    const bwDelta = Number((metrics.bandwidthUsage - avg.bandwidthUsage).toFixed(2))

    if (latDelta >= 5) {
      insights.push({
        id: 'cmp-latency-higher',
        metric: 'Latency vs Avg',
        severity: 'Warning',
        message: `Current latency (${metrics.latency} ms) is +${latDelta} ms above the historical average (${avg.latency} ms).`,
      })
    } else if (latDelta <= -5) {
      insights.push({
        id: 'cmp-latency-better',
        metric: 'Latency vs Avg',
        severity: 'Info',
        message: `Current latency (${metrics.latency} ms) is ${Math.abs(latDelta)} ms better than the historical average (${avg.latency} ms).`,
      })
    }

    if (dlDelta !== null && dlDelta <= -15) {
      insights.push({
        id: 'cmp-dl-lower',
        metric: 'Download vs Avg',
        severity: 'Warning',
        message: `Download speed (${metrics.downloadSpeed} Mbps) is ${Math.abs(dlDelta)}% below the historical average (${avg.downloadSpeed} Mbps).`,
      })
    } else if (dlDelta !== null && dlDelta >= 15) {
      insights.push({
        id: 'cmp-dl-higher',
        metric: 'Download vs Avg',
        severity: 'Info',
        message: `Download speed (${metrics.downloadSpeed} Mbps) is ${dlDelta}% above the historical average (${avg.downloadSpeed} Mbps).`,
      })
    }

    if (bwDelta >= 10) {
      insights.push({
        id: 'cmp-bw-higher',
        metric: 'Bandwidth vs Avg',
        severity: 'Warning',
        message: `Bandwidth usage (${metrics.bandwidthUsage}%) is +${bwDelta}% above the historical average (${avg.bandwidthUsage}%).`,
      })
    }
  } else {
    insights.push({
      id: 'history-warming-up',
      metric: 'Historical Baseline',
      severity: 'Info',
      message: 'More historical readings are needed to compare current performance against averages.',
    })
  }

  return insights
}

function buildCongestionIndicators(metrics) {
  const indicators = []

  if (metrics.bandwidthUsage >= 80) {
    indicators.push(`High bandwidth utilization (${metrics.bandwidthUsage}%)`)
  }
  if (metrics.latency >= 20) {
    indicators.push(`Elevated round-trip latency (${metrics.latency} ms)`)
  }
  if (metrics.packetLoss >= 1) {
    indicators.push(`Active packet loss (${metrics.packetLoss}%)`)
  }
  if (metrics.downloadSpeed < 650 || metrics.uploadSpeed < 260) {
    indicators.push(
      `Reduced throughput (${metrics.downloadSpeed} Mbps DL / ${metrics.uploadSpeed} Mbps UL)`,
    )
  }

  return indicators
}

function buildRecommendations(health, anomalyStats) {
  const map = new Map()

  for (const rec of health.recommendations || []) {
    if (!map.has(rec.id)) {
      map.set(rec.id, {
        id: rec.id,
        category: rec.category,
        severity: normalizeSeverity(rec.severity),
        message: rec.message,
      })
    }
  }

  // Add recurring-anomaly guidance when history shows a persistent pattern
  if (
    anomalyStats &&
    anomalyStats.anomaliesDetected >= 3 &&
    anomalyStats.anomalyPercentage >= 40
  ) {
    map.set('recurring-anomalies', {
      id: 'recurring-anomalies',
      category: 'Anomaly Trend',
      severity: 'Warning',
      message: `${anomalyStats.anomaliesDetected} anomalies recorded (${anomalyStats.anomalyPercentage}% of history). Review recurring peak-load windows and node behavior.`,
    })
    // Avoid contradicting a warning with the "everything healthy" baseline notice
    map.delete('healthy-baseline')
  }

  const order = { Critical: 0, Warning: 1, Info: 2 }
  return [...map.values()].sort((a, b) => (order[a.severity] ?? 3) - (order[b.severity] ?? 3))
}

/**
 * Generates structured, rule-based network insights from actual backend data.
 */
export function generateNetworkInsights({
  metrics,
  health,
  analytics = null,
  anomalyStats = null,
}) {
  const anomalyDetected =
    health.anomalyDetected === true
      ? true
      : health.anomalyDetected === false
        ? false
        : null

  const scoreExplanation = buildHealthExplanation(health)
  const anomalyInsights = buildAnomalyInsights(anomalyDetected, anomalyStats)
  const performanceInsights = buildPerformanceInsights(metrics, analytics)
  const congestionIndicators = buildCongestionIndicators(metrics)
  const recommendations = buildRecommendations(health, anomalyStats)

  const overallSummary =
    anomalyDetected === true
      ? `Network health is ${health.healthCategory} (${health.healthScore}/100) with a confirmed AI anomaly detected by Isolation Forest.`
      : congestionIndicators.length >= 2
        ? `Network health is ${health.healthCategory} (${health.healthScore}/100) with ${congestionIndicators.length} congestion indicators active.`
        : anomalyDetected === null
          ? `Network health is ${health.healthCategory} (${health.healthScore}/100) based on metrics; AI anomaly detection is currently unavailable.`
          : `Network health is ${health.healthCategory} (${health.healthScore}/100) with no confirmed anomalies.`

  const keyObservations = [
    `Health score is ${health.healthScore}/100 (${health.healthCategory}).`,
    anomalyInsights.summary,
  ]

  if (congestionIndicators.length > 0) {
    keyObservations.push(`Active congestion signs: ${congestionIndicators.join('; ')}.`)
  } else {
    keyObservations.push('No active congestion indicators detected in the latest reading.')
  }

  if (analytics && analytics.totalReadings >= 2) {
    keyObservations.push(
      `Compared against ${analytics.totalReadings} historical readings (avg ${analytics.averages.downloadSpeed} Mbps DL, ${analytics.averages.latency} ms latency).`,
    )
  }

  return {
    analysisType: 'rule-based',
    overallSummary,
    healthScore: health.healthScore,
    healthCategory: health.healthCategory,
    scoreExplanation,
    keyObservations,
    anomalyInsights,
    performanceInsights,
    congestionIndicators,
    recommendations,
    metrics,
    sources: {
      metrics: 'simulated-backend',
      anomalyDetection: anomalyDetected === null ? 'unavailable' : 'available',
      networkAnalytics: analytics ? 'available' : 'unavailable',
      anomalyHistory: anomalyStats ? 'available' : 'unavailable',
    },
    timestamp: new Date().toISOString(),
  }
}
