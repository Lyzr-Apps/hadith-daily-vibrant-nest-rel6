'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import parseLLMJson from '@/lib/jsonParser'
import { cn, generateUUID } from '@/lib/utils'
import { uploadAndTrainDocument } from '@/lib/ragKnowledgeBase'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import {
  IoHome,
  IoHomeOutline,
  IoCompass,
  IoCompassOutline,
  IoLibrary,
  IoLibraryOutline,
  IoBookmark,
  IoBookmarkOutline,
} from 'react-icons/io5'
import {
  IoRefresh,
  IoSearch,
  IoCloudUploadOutline,
  IoChevronForward,
  IoAlertCircleOutline,
  IoCheckmarkCircleOutline,
  IoClose,
} from 'react-icons/io5'

// --- Constants ---
const AGENT_ID = '699bef47001885e703d89f9a'
const RAG_ID = '699bef33e9e49857cb77bc7e'
const BOOKMARKS_KEY = 'daily_hadith_bookmarks'

// --- Types ---
interface HadithData {
  id: string
  hadith_arabic: string
  hadith_urdu: string
  hadith_english: string
  source: string
  topic: string
  narrator: string
  explanation: string
}

// --- Sample Data ---
const SAMPLE_HADITHS: HadithData[] = [
  {
    id: 'sample-1',
    hadith_arabic: '\u0625\u0650\u0646\u0651\u064e\u0645\u064e\u0627 \u0627\u0644\u0623\u064e\u0639\u0652\u0645\u064e\u0627\u0644\u064f \u0628\u0650\u0627\u0644\u0646\u0651\u0650\u064a\u0651\u064e\u0627\u062a\u0650\u060c \u0648\u064e\u0625\u0650\u0646\u0651\u064e\u0645\u064e\u0627 \u0644\u0650\u0643\u064f\u0644\u0651\u0650 \u0627\u0645\u0652\u0631\u0650\u0626\u064d \u0645\u064e\u0627 \u0646\u064e\u0648\u064e\u0649',
    hadith_urdu: '\u0628\u06cc\u0634\u06a9 \u0627\u0639\u0645\u0627\u0644 \u06a9\u0627 \u062f\u0627\u0631\u0648\u0645\u062f\u0627\u0631 \u0646\u06cc\u062a\u0648\u06ba \u067e\u0631 \u06c1\u06d2 \u0627\u0648\u0631 \u06c1\u0631 \u0634\u062e\u0635 \u06a9\u0648 \u0648\u06c1\u06cc \u0645\u0644\u06d2 \u06af\u0627 \u062c\u0648 \u0627\u0633 \u0646\u06d2 \u0646\u06cc\u062a \u06a9\u06cc',
    hadith_english: 'Actions are judged by intentions, and everyone will be rewarded according to what they intended.',
    source: 'Sahih al-Bukhari, Book 1, Hadith 1',
    topic: 'Intentions',
    narrator: 'Umar ibn al-Khattab (RA)',
    explanation: 'This foundational Hadith emphasizes that the sincerity of intention (niyyah) determines the value of every action in Islam. It is one of the most important Hadiths and is often the first one taught to students of Islamic knowledge.',
  },
  {
    id: 'sample-2',
    hadith_arabic: '\u0644\u0627 \u064a\u064f\u0624\u0645\u0650\u0646\u064f \u0623\u062d\u062f\u064f\u0643\u0645 \u062d\u062a\u0651\u0649 \u064a\u064f\u062d\u0650\u0628\u0651\u064e \u0644\u0623\u062e\u064a\u0647\u0650 \u0645\u0627 \u064a\u064f\u062d\u0650\u0628\u0651\u064f \u0644\u0646\u0641\u0633\u0647',
    hadith_urdu: '\u062a\u0645 \u0645\u06cc\u06ba \u0633\u06d2 \u06a9\u0648\u0626\u06cc \u0627\u0633 \u0648\u0642\u062a \u062a\u06a9 \u0645\u0648\u0645\u0646 \u0646\u06c1\u06cc\u06ba \u06c1\u0648 \u0633\u06a9\u062a\u0627 \u062c\u0628 \u062a\u06a9 \u0648\u06c1 \u0627\u067e\u0646\u06d2 \u0628\u06be\u0627\u0626\u06cc \u06a9\u06d2 \u0644\u06cc\u06d2 \u0648\u06c1\u06cc \u067e\u0633\u0646\u062f \u0646\u06c1 \u06a9\u0631\u06d2 \u062c\u0648 \u0627\u067e\u0646\u06d2 \u0644\u06cc\u06d2 \u067e\u0633\u0646\u062f \u06a9\u0631\u062a\u0627 \u06c1\u06d2',
    hadith_english: 'None of you truly believes until he loves for his brother what he loves for himself.',
    source: 'Sahih al-Bukhari, Book 2, Hadith 13',
    topic: 'Brotherhood',
    narrator: 'Anas ibn Malik (RA)',
    explanation: 'This Hadith highlights the essence of Islamic brotherhood and empathy, teaching that true faith extends beyond personal gain to encompass genuine care and goodwill toward others.',
  },
  {
    id: 'sample-3',
    hadith_arabic: '\u0645\u064e\u0646\u0652 \u0643\u064e\u0627\u0646\u064e \u064a\u064f\u0624\u0652\u0645\u0650\u0646\u064f \u0628\u0650\u0627\u0644\u0644\u0651\u064e\u0647\u0650 \u0648\u064e\u0627\u0644\u0652\u064a\u064e\u0648\u0652\u0645\u0650 \u0627\u0644\u0622\u062e\u0650\u0631\u0650 \u0641\u064e\u0644\u0652\u064a\u064e\u0642\u064f\u0644\u0652 \u062e\u064e\u064a\u0652\u0631\u064b\u0627 \u0623\u064e\u0648\u0652 \u0644\u0650\u064a\u064e\u0635\u0652\u0645\u064f\u062a\u0652',
    hadith_urdu: '\u062c\u0648 \u0634\u062e\u0635 \u0627\u0644\u0644\u06c1 \u0627\u0648\u0631 \u0622\u062e\u0631\u062a \u06a9\u06d2 \u062f\u0646 \u067e\u0631 \u0627\u06cc\u0645\u0627\u0646 \u0631\u06a9\u06be\u062a\u0627 \u06c1\u06d2 \u0627\u0633\u06d2 \u0686\u0627\u06c1\u06cc\u06d2 \u06a9\u06c1 \u0627\u0686\u06be\u06cc \u0628\u0627\u062a \u06a9\u06c1\u06d2 \u06cc\u0627 \u062e\u0627\u0645\u0648\u0634 \u0631\u06c1\u06d2',
    hadith_english: 'Whoever believes in Allah and the Last Day should speak good or remain silent.',
    source: 'Sahih al-Bukhari, Book 78, Hadith 31',
    topic: 'Speech',
    narrator: 'Abu Hurairah (RA)',
    explanation: 'This Hadith teaches mindfulness in speech, urging believers to consider the impact of their words. It establishes a principle that silence is preferable when one cannot contribute positively to a conversation.',
  },
]

const TOPICS = [
  'Prayer', 'Patience', 'Charity', 'Family', 'Knowledge',
  'Fasting', 'Kindness', 'Honesty', 'Forgiveness', 'Gratitude',
]

const COLLECTIONS = [
  { name: 'Sahih Bukhari', desc: 'The most authentic collection of Hadith, compiled by Imam al-Bukhari.' },
  { name: 'Sahih Muslim', desc: 'The second most authentic collection, compiled by Imam Muslim.' },
  { name: 'Sunan Abu Dawud', desc: 'A major collection focused on legal Hadiths by Imam Abu Dawud.' },
  { name: 'Jami at-Tirmidhi', desc: 'A comprehensive collection with grading commentary by Imam at-Tirmidhi.' },
  { name: 'Sunan an-Nasai', desc: 'Known for its critical selection criteria, compiled by Imam an-Nasai.' },
  { name: 'Sunan Ibn Majah', desc: 'One of the six major collections, compiled by Imam Ibn Majah.' },
]

// --- Error Boundary ---
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// --- Markdown renderer ---
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-1.5">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

// --- Loading Shimmer ---
function HadithShimmer() {
  return (
    <Card className="bg-card border-border shadow-md overflow-hidden">
      <CardContent className="p-6 space-y-4">
        <div className="space-y-2">
          <div className="animate-pulse bg-muted rounded h-6 w-full" />
          <div className="animate-pulse bg-muted rounded h-6 w-4/5 ml-auto" />
        </div>
        <Separator className="bg-border" />
        <div className="space-y-2">
          <div className="animate-pulse bg-muted rounded h-5 w-full" />
          <div className="animate-pulse bg-muted rounded h-5 w-3/4 ml-auto" />
        </div>
        <Separator className="bg-border" />
        <div className="space-y-2">
          <div className="animate-pulse bg-muted rounded h-4 w-full" />
          <div className="animate-pulse bg-muted rounded h-4 w-5/6" />
          <div className="animate-pulse bg-muted rounded h-4 w-2/3" />
        </div>
        <div className="flex gap-2 pt-2">
          <div className="animate-pulse bg-muted rounded-full h-6 w-24" />
          <div className="animate-pulse bg-muted rounded-full h-6 w-20" />
        </div>
      </CardContent>
    </Card>
  )
}

// --- Hadith Card ---
function HadithCard({
  hadith,
  isBookmarked,
  onToggleBookmark,
  compact = false,
  expanded = false,
  onToggleExpand,
}: {
  hadith: HadithData
  isBookmarked: boolean
  onToggleBookmark: (h: HadithData) => void
  compact?: boolean
  expanded?: boolean
  onToggleExpand?: () => void
}) {
  const showFull = !compact || expanded

  return (
    <Card
      className={cn(
        'bg-card border-border shadow-md overflow-hidden transition-all duration-300',
        compact && !expanded && 'cursor-pointer hover:shadow-lg hover:border-accent/30'
      )}
      onClick={compact && !expanded && onToggleExpand ? onToggleExpand : undefined}
    >
      <CardContent className="p-5 md:p-6 relative">
        {/* Bookmark */}
        <button
          onClick={(e) => {
            e.stopPropagation()
            onToggleBookmark(hadith)
          }}
          className="absolute top-4 right-4 p-1.5 rounded-md transition-colors hover:bg-secondary z-10"
          aria-label={isBookmarked ? 'Remove bookmark' : 'Add bookmark'}
        >
          {isBookmarked ? (
            <IoBookmark className="w-5 h-5 text-accent" />
          ) : (
            <IoBookmarkOutline className="w-5 h-5 text-muted-foreground" />
          )}
        </button>

        <div className="space-y-4 pr-8">
          {/* Arabic */}
          {hadith.hadith_arabic && (
            <p
              dir="rtl"
              className="font-serif text-xl md:text-2xl leading-relaxed text-foreground"
              style={{ lineHeight: '2' }}
            >
              {hadith.hadith_arabic}
            </p>
          )}

          {showFull && (
            <>
              {hadith.hadith_arabic && hadith.hadith_urdu && <Separator className="bg-border/60" />}

              {/* Urdu */}
              {hadith.hadith_urdu && (
                <p
                  dir="rtl"
                  className="font-serif text-base md:text-lg leading-relaxed text-foreground/80"
                  style={{ lineHeight: '1.9' }}
                >
                  {hadith.hadith_urdu}
                </p>
              )}

              {hadith.hadith_urdu && hadith.hadith_english && <Separator className="bg-border/60" />}
            </>
          )}

          {/* English */}
          {hadith.hadith_english && (
            <p className="font-sans text-sm md:text-base leading-relaxed text-foreground/90" style={{ lineHeight: '1.65' }}>
              {hadith.hadith_english}
            </p>
          )}

          {showFull && (
            <>
              {/* Metadata */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {hadith.source && (
                  <Badge className="bg-accent text-accent-foreground text-xs font-medium">
                    {hadith.source}
                  </Badge>
                )}
                {hadith.narrator && (
                  <span className="text-xs text-muted-foreground">
                    Narrated by {hadith.narrator}
                  </span>
                )}
                {hadith.topic && (
                  <Badge variant="outline" className="text-xs border-accent/40 text-foreground/70">
                    {hadith.topic}
                  </Badge>
                )}
              </div>

              {/* Explanation */}
              {hadith.explanation && (
                <div className="pt-1">
                  <p className="text-sm text-muted-foreground italic leading-relaxed" style={{ lineHeight: '1.65' }}>
                    {hadith.explanation}
                  </p>
                </div>
              )}
            </>
          )}

          {/* Compact expand hint */}
          {compact && !expanded && (
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <span>Tap to read more</span>
              <IoChevronForward className="w-3 h-3" />
            </div>
          )}

          {/* Compact collapse */}
          {compact && expanded && onToggleExpand && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onToggleExpand()
              }}
              className="text-xs text-accent hover:underline mt-1"
            >
              Show less
            </button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

// --- Agent call helper ---
async function fetchHadith(message: string): Promise<{ data: HadithData | null; error: string | null }> {
  try {
    const result = await callAIAgent(message, AGENT_ID)
    if (result.success) {
      const rawResult = result?.response?.result
      const parsed = parseLLMJson(rawResult)

      if (parsed && typeof parsed === 'object' && !parsed.error) {
        const hadith: HadithData = {
          id: generateUUID(),
          hadith_arabic: parsed?.hadith_arabic ?? '',
          hadith_urdu: parsed?.hadith_urdu ?? '',
          hadith_english: parsed?.hadith_english ?? '',
          source: parsed?.source ?? '',
          topic: parsed?.topic ?? '',
          narrator: parsed?.narrator ?? '',
          explanation: parsed?.explanation ?? '',
        }
        return { data: hadith, error: null }
      }
      return { data: null, error: 'Could not parse agent response.' }
    }
    return { data: null, error: result?.error ?? 'Agent call failed.' }
  } catch (err) {
    return { data: null, error: err instanceof Error ? err.message : 'Network error.' }
  }
}

// --- Tab: Home ---
function HomeTab({
  dailyHadith,
  loading,
  error,
  onRefresh,
  isBookmarked,
  onToggleBookmark,
  showSample,
}: {
  dailyHadith: HadithData | null
  loading: boolean
  error: string | null
  onRefresh: () => void
  isBookmarked: (id: string) => boolean
  onToggleBookmark: (h: HadithData) => void
  showSample: boolean
}) {
  const [dateStr, setDateStr] = useState('')

  useEffect(() => {
    setDateStr(
      new Date().toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    )
  }, [])

  const displayHadith = showSample ? SAMPLE_HADITHS[0] : dailyHadith

  return (
    <div className="space-y-6">
      {/* Date */}
      <div className="text-center">
        <p className="text-xs tracking-widest uppercase text-muted-foreground font-sans">{dateStr}</p>
        <h2 className="font-serif text-lg font-semibold text-foreground mt-1">Hadith of the Day</h2>
      </div>

      {/* Content */}
      {loading ? (
        <HadithShimmer />
      ) : error && !showSample ? (
        <Card className="bg-card border-border shadow-md">
          <CardContent className="p-6 text-center space-y-3">
            <IoAlertCircleOutline className="w-10 h-10 text-destructive mx-auto" />
            <p className="text-sm text-muted-foreground">{error}</p>
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              className="border-accent/40 text-foreground hover:bg-secondary"
            >
              <IoRefresh className="w-4 h-4 mr-2" />
              Try Again
            </Button>
          </CardContent>
        </Card>
      ) : displayHadith ? (
        <HadithCard
          hadith={displayHadith}
          isBookmarked={isBookmarked(displayHadith.id)}
          onToggleBookmark={onToggleBookmark}
        />
      ) : (
        <Card className="bg-card border-border shadow-md">
          <CardContent className="p-6 text-center">
            <p className="text-sm text-muted-foreground">Loading your daily Hadith...</p>
          </CardContent>
        </Card>
      )}

      {/* Next Hadith */}
      <div className="flex justify-center">
        <Button
          variant="outline"
          onClick={onRefresh}
          disabled={loading}
          className="border-accent/40 text-foreground hover:bg-secondary gap-2"
        >
          <IoRefresh className={cn('w-4 h-4', loading && 'animate-spin')} />
          Next Hadith
        </Button>
      </div>
    </div>
  )
}

// --- Tab: Explore ---
function ExploreTab({
  isBookmarked,
  onToggleBookmark,
  showSample,
  activeAgentRef,
}: {
  isBookmarked: (id: string) => boolean
  onToggleBookmark: (h: HadithData) => void
  showSample: boolean
  activeAgentRef: React.MutableRefObject<(id: string | null) => void>
}) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<HadithData[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const handleSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) return
    setLoading(true)
    setError(null)
    activeAgentRef.current(AGENT_ID)

    const msg = `Show me an authentic Hadith about "${searchQuery}". Provide the Arabic text, Urdu transliteration, English translation, source, narrator, topic, and a brief explanation.`
    const res = await fetchHadith(msg)

    activeAgentRef.current(null)
    setLoading(false)

    if (res.data) {
      setResults((prev) => [res.data as HadithData, ...prev])
    } else {
      setError(res.error)
    }
  }, [activeAgentRef])

  const displayResults = showSample ? SAMPLE_HADITHS : results

  return (
    <div className="space-y-5">
      {/* Topics */}
      <div>
        <h3 className="font-serif text-sm font-medium text-muted-foreground mb-3 tracking-wide uppercase">Browse by Topic</h3>
        <div className="flex flex-wrap gap-2">
          {TOPICS.map((topic) => (
            <button
              key={topic}
              onClick={() => {
                setQuery(topic)
                handleSearch(topic)
              }}
              disabled={loading}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-secondary text-secondary-foreground border border-border hover:bg-accent hover:text-accent-foreground transition-colors disabled:opacity-50"
            >
              {topic}
            </button>
          ))}
        </div>
      </div>

      <Separator className="bg-border/60" />

      {/* Search results */}
      {loading && <HadithShimmer />}

      {error && !showSample && (
        <Card className="bg-card border-border shadow-md">
          <CardContent className="p-4 text-center space-y-2">
            <IoAlertCircleOutline className="w-8 h-8 text-destructive mx-auto" />
            <p className="text-sm text-muted-foreground">{error}</p>
          </CardContent>
        </Card>
      )}

      {displayResults.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-serif text-sm font-medium text-muted-foreground tracking-wide uppercase">Results</h3>
          {displayResults.map((h) => (
            <HadithCard
              key={h.id}
              hadith={h}
              isBookmarked={isBookmarked(h.id)}
              onToggleBookmark={onToggleBookmark}
              compact
              expanded={expandedId === h.id}
              onToggleExpand={() => setExpandedId(expandedId === h.id ? null : h.id)}
            />
          ))}
        </div>
      )}

      {!loading && displayResults.length === 0 && !error && !showSample && (
        <div className="text-center py-10">
          <IoSearch className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">Select a topic or search below to discover Hadiths.</p>
        </div>
      )}

      {/* Search input */}
      <div className="flex gap-2">
        <Input
          placeholder="Ask about any topic..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSearch(query)
          }}
          className="bg-secondary border-border text-foreground placeholder:text-muted-foreground"
        />
        <Button
          onClick={() => handleSearch(query)}
          disabled={loading || !query.trim()}
          className="bg-accent text-accent-foreground hover:bg-accent/90 shrink-0"
        >
          <IoSearch className="w-4 h-4" />
        </Button>
      </div>
    </div>
  )
}

// --- Tab: Collections ---
function CollectionsTab({
  isBookmarked,
  onToggleBookmark,
  showSample,
  activeAgentRef,
}: {
  isBookmarked: (id: string) => boolean
  onToggleBookmark: (h: HadithData) => void
  showSample: boolean
  activeAgentRef: React.MutableRefObject<(id: string | null) => void>
}) {
  const [selectedCollection, setSelectedCollection] = useState<string | null>(null)
  const [result, setResult] = useState<HadithData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploadStatus, setUploadStatus] = useState<{ type: 'idle' | 'uploading' | 'success' | 'error'; message: string }>({ type: 'idle', message: '' })

  const handleSelectCollection = async (name: string) => {
    setSelectedCollection(name)
    setLoading(true)
    setError(null)
    setResult(null)
    activeAgentRef.current(AGENT_ID)

    const msg = `Show me an authentic, well-known Hadith from ${name}. Provide the Arabic text, Urdu transliteration, English translation, full source reference, narrator, topic, and a brief explanation.`
    const res = await fetchHadith(msg)

    activeAgentRef.current(null)
    setLoading(false)

    if (res.data) {
      setResult(res.data)
    } else {
      setError(res.error)
    }
  }

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadStatus({ type: 'uploading', message: `Uploading ${file.name}...` })

    try {
      const res = await uploadAndTrainDocument(RAG_ID, file)
      if (res.success) {
        setUploadStatus({ type: 'success', message: `${file.name} uploaded and trained successfully.` })
      } else {
        setUploadStatus({ type: 'error', message: res.error ?? 'Upload failed.' })
      }
    } catch (err) {
      setUploadStatus({ type: 'error', message: err instanceof Error ? err.message : 'Upload error.' })
    }

    // Reset input
    e.target.value = ''
  }

  const displayResult = showSample ? SAMPLE_HADITHS[1] : result

  return (
    <div className="space-y-5">
      <h3 className="font-serif text-sm font-medium text-muted-foreground tracking-wide uppercase">Hadith Collections</h3>

      <div className="grid grid-cols-1 gap-3">
        {COLLECTIONS.map((col) => (
          <button
            key={col.name}
            onClick={() => handleSelectCollection(col.name)}
            disabled={loading}
            className={cn(
              'text-left p-4 rounded-lg border transition-all duration-200',
              selectedCollection === col.name
                ? 'bg-accent/15 border-accent/40'
                : 'bg-card border-border hover:border-accent/30 hover:shadow-sm'
            )}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-serif font-medium text-sm text-foreground">{col.name}</p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{col.desc}</p>
              </div>
              <IoChevronForward className="w-4 h-4 text-muted-foreground shrink-0 ml-2" />
            </div>
          </button>
        ))}
      </div>

      {/* Result */}
      {selectedCollection && (
        <div className="space-y-3 pt-2">
          <Separator className="bg-border/60" />
          <h4 className="font-serif text-sm text-muted-foreground">
            From {selectedCollection}
          </h4>
          {loading ? (
            <HadithShimmer />
          ) : error && !showSample ? (
            <Card className="bg-card border-border">
              <CardContent className="p-4 text-center space-y-2">
                <IoAlertCircleOutline className="w-8 h-8 text-destructive mx-auto" />
                <p className="text-sm text-muted-foreground">{error}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleSelectCollection(selectedCollection)}
                  className="border-accent/40 text-foreground"
                >
                  Retry
                </Button>
              </CardContent>
            </Card>
          ) : displayResult ? (
            <HadithCard
              hadith={displayResult}
              isBookmarked={isBookmarked(displayResult.id)}
              onToggleBookmark={onToggleBookmark}
            />
          ) : null}
        </div>
      )}

      {/* Knowledge base upload */}
      <div className="pt-4">
        <Separator className="bg-border/60 mb-4" />
        <div className="space-y-3">
          <h4 className="font-serif text-xs font-medium text-muted-foreground tracking-wide uppercase">Enrich Knowledge Base</h4>
          <p className="text-xs text-muted-foreground">Upload PDF, DOCX, or TXT files to expand the Hadith knowledge.</p>
          <label className="flex items-center justify-center gap-2 p-4 rounded-lg border border-dashed border-border hover:border-accent/40 cursor-pointer transition-colors bg-secondary/30">
            <IoCloudUploadOutline className="w-5 h-5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Choose a file to upload</span>
            <input
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={handleUpload}
              className="hidden"
            />
          </label>

          {uploadStatus.type !== 'idle' && (
            <div className={cn(
              'flex items-center gap-2 p-3 rounded-lg text-xs',
              uploadStatus.type === 'uploading' && 'bg-secondary text-foreground',
              uploadStatus.type === 'success' && 'bg-accent/10 text-accent-foreground',
              uploadStatus.type === 'error' && 'bg-destructive/10 text-destructive'
            )}>
              {uploadStatus.type === 'uploading' && (
                <IoRefresh className="w-4 h-4 animate-spin shrink-0" />
              )}
              {uploadStatus.type === 'success' && (
                <IoCheckmarkCircleOutline className="w-4 h-4 shrink-0" />
              )}
              {uploadStatus.type === 'error' && (
                <IoAlertCircleOutline className="w-4 h-4 shrink-0" />
              )}
              <span className="flex-1">{uploadStatus.message}</span>
              <button onClick={() => setUploadStatus({ type: 'idle', message: '' })}>
                <IoClose className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// --- Tab: Bookmarks ---
function BookmarksTab({
  bookmarks,
  onToggleBookmark,
}: {
  bookmarks: HadithData[]
  onToggleBookmark: (h: HadithData) => void
}) {
  const [expandedId, setExpandedId] = useState<string | null>(null)

  if (bookmarks.length === 0) {
    return (
      <div className="text-center py-16 space-y-3">
        <IoBookmarkOutline className="w-12 h-12 text-muted-foreground/30 mx-auto" />
        <p className="text-sm text-muted-foreground">No bookmarks yet</p>
        <p className="text-xs text-muted-foreground/70">Tap the bookmark icon on any Hadith to save it here.</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-serif text-sm font-medium text-muted-foreground tracking-wide uppercase">
          Saved Hadiths
        </h3>
        <span className="text-xs text-muted-foreground">{bookmarks.length} saved</span>
      </div>
      {bookmarks.map((h) => (
        <HadithCard
          key={h.id}
          hadith={h}
          isBookmarked={true}
          onToggleBookmark={onToggleBookmark}
          compact
          expanded={expandedId === h.id}
          onToggleExpand={() => setExpandedId(expandedId === h.id ? null : h.id)}
        />
      ))}
    </div>
  )
}

// --- Main Page ---
export default function Page() {
  const [activeTab, setActiveTab] = useState<'home' | 'explore' | 'collections' | 'bookmarks'>('home')
  const [dailyHadith, setDailyHadith] = useState<HadithData | null>(null)
  const [dailyLoading, setDailyLoading] = useState(false)
  const [dailyError, setDailyError] = useState<string | null>(null)
  const [bookmarks, setBookmarks] = useState<HadithData[]>([])
  const [showSample, setShowSample] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)
  const hasFetchedRef = useRef(false)

  const activeAgentRef = useRef<(id: string | null) => void>((id) => setActiveAgentId(id))
  activeAgentRef.current = (id) => setActiveAgentId(id)

  // Load bookmarks from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(BOOKMARKS_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setBookmarks(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  // Save bookmarks to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks))
    } catch {
      // ignore
    }
  }, [bookmarks])

  // Auto-load daily hadith
  const loadDailyHadith = useCallback(async () => {
    setDailyLoading(true)
    setDailyError(null)
    setActiveAgentId(AGENT_ID)

    const res = await fetchHadith(
      'Give me the Hadith of the Day - a well-known, impactful authentic Hadith'
    )

    setActiveAgentId(null)
    setDailyLoading(false)

    if (res.data) {
      setDailyHadith(res.data)
    } else {
      setDailyError(res.error ?? 'Could not retrieve Hadith - please try again')
    }
  }, [])

  useEffect(() => {
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true
      loadDailyHadith()
    }
  }, [loadDailyHadith])

  // Bookmark helpers
  const isBookmarked = useCallback(
    (id: string) => bookmarks.some((b) => b.id === id),
    [bookmarks]
  )

  const toggleBookmark = useCallback((hadith: HadithData) => {
    setBookmarks((prev) => {
      const exists = prev.some((b) => b.id === hadith.id)
      if (exists) {
        return prev.filter((b) => b.id !== hadith.id)
      }
      return [hadith, ...prev]
    })
  }, [])

  const tabs = [
    { id: 'home' as const, label: 'Home', iconActive: IoHome, iconInactive: IoHomeOutline },
    { id: 'explore' as const, label: 'Explore', iconActive: IoCompass, iconInactive: IoCompassOutline },
    { id: 'collections' as const, label: 'Collections', iconActive: IoLibrary, iconInactive: IoLibraryOutline },
    { id: 'bookmarks' as const, label: 'Bookmarks', iconActive: IoBookmark, iconInactive: IoBookmarkOutline },
  ]

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        {/* Header */}
        <header className="shrink-0 pt-6 pb-4 px-5 border-b border-border">
          <div className="max-w-lg mx-auto flex items-center justify-between">
            <div>
              <h1 className="font-serif text-xl font-semibold text-foreground tracking-wide">Daily Hadith</h1>
              <p className="text-xs text-muted-foreground tracking-wider uppercase mt-0.5">Authentic Prophetic Traditions</p>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample</Label>
              <Switch
                id="sample-toggle"
                checked={showSample}
                onCheckedChange={setShowSample}
              />
            </div>
          </div>
          {/* Accent line */}
          <div className="max-w-lg mx-auto mt-3">
            <div className="h-px bg-gradient-to-r from-transparent via-accent/50 to-transparent" />
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto pb-24">
          <div className="max-w-lg mx-auto px-5 py-6">
            {activeTab === 'home' && (
              <HomeTab
                dailyHadith={dailyHadith}
                loading={dailyLoading}
                error={dailyError}
                onRefresh={loadDailyHadith}
                isBookmarked={isBookmarked}
                onToggleBookmark={toggleBookmark}
                showSample={showSample}
              />
            )}
            {activeTab === 'explore' && (
              <ExploreTab
                isBookmarked={isBookmarked}
                onToggleBookmark={toggleBookmark}
                showSample={showSample}
                activeAgentRef={activeAgentRef}
              />
            )}
            {activeTab === 'collections' && (
              <CollectionsTab
                isBookmarked={isBookmarked}
                onToggleBookmark={toggleBookmark}
                showSample={showSample}
                activeAgentRef={activeAgentRef}
              />
            )}
            {activeTab === 'bookmarks' && (
              <BookmarksTab
                bookmarks={showSample ? SAMPLE_HADITHS : bookmarks}
                onToggleBookmark={toggleBookmark}
              />
            )}
          </div>

          {/* Agent status */}
          <div className="max-w-lg mx-auto px-5 pb-4">
            <div className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground font-sans">Daily Hadith Agent</span>
                <div className="flex items-center gap-1.5">
                  <div className={cn(
                    'w-1.5 h-1.5 rounded-full',
                    activeAgentId === AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/30'
                  )} />
                  <span className="text-xs text-muted-foreground">
                    {activeAgentId === AGENT_ID ? 'Processing' : 'Ready'}
                  </span>
                </div>
              </div>
              <p className="text-xs text-muted-foreground/60 mt-1 leading-relaxed">Retrieves authentic Hadiths with Arabic, Urdu, and English translations from major collections.</p>
            </div>
          </div>
        </main>

        {/* Bottom Tab Bar */}
        <nav className="fixed bottom-0 left-0 right-0 bg-card/95 backdrop-blur-md border-t border-border z-50">
          <div className="max-w-lg mx-auto flex items-stretch">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id
              const Icon = isActive ? tab.iconActive : tab.iconInactive
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'flex-1 flex flex-col items-center justify-center py-3 gap-0.5 transition-colors',
                    isActive ? 'text-accent' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-medium">{tab.label}</span>
                </button>
              )
            })}
          </div>
        </nav>
      </div>
    </ErrorBoundary>
  )
}
