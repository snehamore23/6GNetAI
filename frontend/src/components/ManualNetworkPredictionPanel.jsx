import { memo, useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertCircle,
  RefreshCw,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { getMLPrediction } from '../services/api'
import {
  EMPTY_MANUAL_VALUES,
  MANUAL_METRIC_FIELDS,
  validateManualMetrics,
} from '../utils/manualPrediction'

const PROBABILITY_ORDER = ['Optimal', 'Normal', 'Warning', 'Critical']

const STATUS_STYLES = {
  Optimal: {
    badge: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300',
    text: 'text-emerald-400',
    bar: 'bg-gradient-to-r from-emerald-500 to-emerald-400',
  },
  Normal: {
    badge: 'border-neon-blue/40 bg-neon-blue/15 text-neon-blue',
    text: 'text-neon-blue',
    bar: 'bg-gradient-to-r from-blue-500 to-neon-blue',
  },
  Warning: {
    badge: 'border-amber-500/40 bg-amber-500/15 text-amber-300',
    text: 'text-amber-400',
    bar: 'bg-gradient-to-r from-amber-500 to-orange-400',
  },
  Critical: {
    badge: 'border-rose-500/40 bg-rose-500/15 text-rose-300',
    text: 'text-rose-400',
    bar: 'bg-gradient-to-r from-rose-500 to-rose-400',
  },
}

function getOrderedProbabilities(probabilities) {
  if (!probabilities || typeof probabilities !== 'object') return []

  const known = PROBABILITY_ORDER.filter(
    (label) =>
      Object.hasOwn(probabilities, label) &&
      typeof probabilities[label] === 'number' &&
      Number.isFinite(probabilities[label]),
  ).map((label) => ({ label, value: probabilities[label] }))

  const extra = Object.entries(probabilities)
    .filter(
      ([label, value]) =>
        !PROBABILITY_ORDER.includes(label) &&
        typeof value === 'number' &&
        Number.isFinite(value),
    )
    .map(([label, value]) => ({ label, value }))

  return [...known, ...extra]
}

function ManualNetworkPredictionPanel() {
  const [values, setValues] = useState(EMPTY_MANUAL_VALUES)
  const [fieldErrors, setFieldErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [requestError, setRequestError] = useState(null)
  const [result, setResult] = useState(null)

  const abortRef = useRef(null)

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
    }
  }, [])

  const handleChange = useCallback((key, value) => {
    setValues((prev) => ({ ...prev, [key]: value }))
    setFieldErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }, [])

  const handleReset = useCallback(() => {
    abortRef.current?.abort()
    setValues(EMPTY_MANUAL_VALUES)
    setFieldErrors({})
    setRequestError(null)
    setResult(null)
    setLoading(false)
  }, [])

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault()

      const { valid, errors, payload } = validateManualMetrics(values)
      if (!valid) {
        setFieldErrors(errors)
        setRequestError(null)
        return
      }

      setFieldErrors({})
      setRequestError(null)
      setLoading(true)

      abortRef.current?.abort()
      const controller = new AbortController()
      abortRef.current = controller

      try {
        const response = await getMLPrediction(payload, {
          signal: controller.signal,
        })

        if (!response?.success || !response?.prediction?.network_status) {
          throw new Error(
            'Prediction request succeeded, but the server returned an unexpected response.',
          )
        }

        setResult({
          prediction: response.prediction,
          input: response.input ?? payload,
          predictedAt: new Date().toLocaleTimeString(),
        })
      } catch (error) {
        if (error.name === 'AbortError') return
        setResult(null)
        setRequestError(
          error.message ||
            'Unable to predict network status. Please ensure the backend and ML services are running.',
        )
      } finally {
        if (abortRef.current === controller) {
          setLoading(false)
        }
      }
    },
    [values],
  )

  const prediction = result?.prediction ?? null
  const predictedStatus = prediction?.network_status ?? null
  const confidence =
    typeof prediction?.confidence === 'number' &&
    Number.isFinite(prediction.confidence)
      ? prediction.confidence
      : null
  const probabilities = getOrderedProbabilities(prediction?.probabilities)
  const statusStyle = predictedStatus
    ? STATUS_STYLES[predictedStatus] ?? STATUS_STYLES.Normal
    : null
  const hasAnyInput = Object.values(values).some((val) => String(val).trim() !== '')

  return (
    <div className="card-surface scroll-mt-20 rounded-2xl p-5 [overflow-anchor:none]">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-neon-blue/15 text-neon-blue ring-1 ring-neon-blue/35">
            <SlidersHorizontal className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white">
              Manual Network Prediction
            </h2>
            <p className="text-xs text-slate-400">
              Enter custom network metrics to test the existing ML prediction API
              (POST /api/ml/predict)
            </p>
          </div>
        </div>

        <span className="rounded-full border border-neon-purple/35 bg-neon-purple/10 px-2.5 py-0.5 text-[11px] font-medium text-purple-300">
          On-Demand ML Test
        </span>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        {/* Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4 xl:col-span-3"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MANUAL_METRIC_FIELDS.map((field) => {
              const inputId = `manual-${field.key}`
              const errorId = `${inputId}-error`
              const errorMsg = fieldErrors[field.key]

              return (
                <div key={field.key} className="min-w-0 space-y-1.5">
                  <label
                    htmlFor={inputId}
                    className="block text-xs font-medium text-slate-300"
                  >
                    {field.label}
                  </label>
                  <input
                    id={inputId}
                    name={field.key}
                    type="number"
                    inputMode="decimal"
                    step={field.step}
                    min={field.min}
                    max={field.max ?? undefined}
                    value={values[field.key]}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    aria-invalid={Boolean(errorMsg)}
                    aria-describedby={errorMsg ? errorId : undefined}
                    className={`w-full rounded-lg border bg-navy-900 px-3 py-2 text-sm text-white placeholder:text-slate-500 transition-colors focus:outline-none ${
                      errorMsg
                        ? 'border-rose-500/60 focus:border-rose-400'
                        : 'border-navy-700 focus:border-neon-blue/60'
                    }`}
                  />
                  <p
                    id={errorId}
                    className={`min-h-4 text-[11px] leading-4 ${
                      errorMsg ? 'text-rose-300' : 'invisible select-none'
                    }`}
                    aria-hidden={!errorMsg}
                  >
                    {errorMsg || '\u00A0'}
                  </p>
                </div>
              )
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-neon-purple/50 bg-gradient-to-r from-neon-purple/80 via-neon-indigo/80 to-neon-blue/80 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-neon-purple/20 transition-all hover:from-neon-purple hover:via-neon-indigo hover:to-neon-blue disabled:cursor-wait disabled:opacity-70 sm:w-auto"
            >
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Predicting...</span>
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4" />
                  <span>Predict Network Status</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleReset}
              disabled={!hasAnyInput && !result && !requestError}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-navy-700 bg-navy-900 px-3.5 py-2.5 text-xs font-medium text-slate-300 transition-colors hover:border-neon-blue/50 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-navy-700 disabled:hover:text-slate-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          </div>

          {requestError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{requestError}</span>
            </div>
          )}
        </form>

        {/* Prediction result */}
        <div className="flex flex-col justify-between rounded-xl border border-navy-700/80 bg-navy-900/60 p-4 xl:col-span-2">
          {!result && !loading && (
            <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-center text-xs text-slate-400">
              <Sparkles className="h-5 w-5 text-neon-purple/70" />
              <p className="max-w-xs">
                Enter all five metric values and click{' '}
                <strong className="text-slate-200">
                  Predict Network Status
                </strong>{' '}
                to see the model output.
              </p>
            </div>
          )}

          {loading && (
            <div className="flex h-full min-h-40 flex-col items-center justify-center gap-2 text-center text-xs text-slate-300">
              <RefreshCw className="h-5 w-5 animate-spin text-neon-blue" />
              <span>Sending metrics to the ML prediction service...</span>
            </div>
          )}

          {!loading && result && statusStyle && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
                    Predicted Network Status
                  </p>
                  <p className={`mt-1 text-2xl font-bold ${statusStyle.text}`}>
                    {predictedStatus}
                  </p>
                </div>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${statusStyle.badge}`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {predictedStatus}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-lg border border-navy-700/70 bg-navy-950/60 px-3 py-2 text-xs">
                <span className="text-slate-400">Confidence</span>
                <span className="font-semibold text-neon-purple">
                  {confidence !== null ? `${confidence.toFixed(2)}%` : 'Unavailable'}
                </span>
              </div>

              {probabilities.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-200">
                    Prediction Probabilities
                  </p>
                  <div className="space-y-2">
                    {probabilities.map(({ label, value }) => {
                      const isSelected = label === predictedStatus
                      const style = STATUS_STYLES[label] ?? STATUS_STYLES.Normal
                      return (
                        <div key={label} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span
                              className={
                                isSelected
                                  ? `font-semibold ${style.text}`
                                  : 'text-slate-400'
                              }
                            >
                              {label}
                            </span>
                            <span
                              className={
                                isSelected
                                  ? 'font-semibold text-white'
                                  : 'font-medium text-slate-300'
                              }
                            >
                              {value.toFixed(2)}%
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-navy-800">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${style.bar} ${
                                isSelected ? 'opacity-100' : 'opacity-65'
                              }`}
                              style={{
                                width: `${Math.min(100, Math.max(0, value))}%`,
                              }}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}

              <p className="border-t border-navy-700/70 pt-2 text-[11px] text-slate-500">
                Predicted at {result.predictedAt} • DL {result.input.download_speed}{' '}
                Mbps, UL {result.input.upload_speed} Mbps, Latency{' '}
                {result.input.latency} ms, Loss {result.input.packet_loss}%, BW{' '}
                {result.input.bandwidth_usage}%
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default memo(ManualNetworkPredictionPanel)
