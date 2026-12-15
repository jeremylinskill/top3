import AppText from '@/components/app-text';
import PrimaryButton from '@/components/primary-button';
import { useCollectionOptions } from '@/context/collection-options-context';
import { useAppColors } from '@/hooks/use-app-colors';
import { searchMovies } from '@/providers/movies-and-tv';
import { getAdminMovieFranchise, saveAdminMovieFranchise } from '@/services/admin-movie-franchise-service';
import { franchiseAdminId, franchiseAdminProblem, toFranchiseAdminMovie, type FranchiseAdminDefinition, type FranchiseAdminMovie } from '@/services/movie-franchise-admin-model';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Image, Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const empty = (): FranchiseAdminDefinition => ({ id: '', name: '', description: '', active: false, version: null, movies: [] });
const errorText = (e: unknown) => e instanceof Error ? e.message : 'Something went wrong. Please try again.';

/** Rendered only inside the administrator-gated Manage List Ideas overview. */
export default function AdminMovieFranchiseManager() {
  const colors = useAppColors();
  const { options, refreshOptions } = useCollectionOptions();
  const franchises = options.filter(o => o.categoryId === 'movies' && o.kind === 'franchise');
  const [editor, setEditor] = useState<FranchiseAdminDefinition | null>(null);
  const [baseline, setBaseline] = useState<FranchiseAdminDefinition | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<FranchiseAdminMovie[]>([]);
  const [searching, setSearching] = useState(false);
  const [searched, setSearched] = useState(false);
  const request = useRef<AbortController | null>(null);
  useEffect(() => () => request.current?.abort(), []);
  const locked = new Set(baseline?.version ? baseline.movies.map(m => m.id) : []);
  const dirty = JSON.stringify(editor) !== JSON.stringify(baseline);
  const problem = editor ? franchiseAdminProblem(editor) : undefined;
  const nameConflict = Boolean(editor && !editor.version && franchises.some(o => o.id === editor.id));

  function clearSearch() {
    request.current?.abort(); request.current = null;
    setSearching(false); setSearched(false); setResults([]); setQuery('');
  }
  function resetEditor(next: FranchiseAdminDefinition) {
    setEditor(next); setBaseline(next); setError(''); clearSearch();
  }
  async function open(id?: string) {
    if (busyRef.current) return;
    if (!id) { resetEditor(empty()); return; }
    busyRef.current = true; setBusy(true); setError('');
    try { resetEditor(await getAdminMovieFranchise(id)); }
    catch (e) { setError(errorText(e)); }
    finally { busyRef.current = false; setBusy(false); }
  }
  function close() {
    if (busyRef.current) return;
    const discard = () => { clearSearch(); setEditor(null); setBaseline(null); setError(''); };
    if (dirty) Alert.alert('Discard changes?', 'Unsaved franchise edits will be lost.', [
      { text: 'Keep editing', style: 'cancel' }, { text: 'Discard', style: 'destructive', onPress: discard },
    ]); else discard();
  }
  function changeQuery(value: string) {
    request.current?.abort(); request.current = null;
    setQuery(value); setResults([]); setSearching(false); setSearched(false);
  }
  async function runSearch() {
    if (busyRef.current || !query.trim()) return;
    request.current?.abort();
    const controller = new AbortController(); request.current = controller;
    setSearching(true); setSearched(false); setError(''); setResults([]);
    try {
      const movies = await searchMovies(query.trim(), undefined, controller.signal);
      if (controller.signal.aborted || request.current !== controller) return;
      const unique = new Map<string, FranchiseAdminMovie>();
      for (const item of movies) { const movie = toFranchiseAdminMovie(item); if (movie) unique.set(movie.id, movie); }
      setResults([...unique.values()]); setSearched(true);
    } catch (e) { if (!controller.signal.aborted && request.current === controller) setError(errorText(e)); }
    finally { if (request.current === controller) { setSearching(false); request.current = null; } }
  }
  async function save(active: boolean) {
    if (!editor || busyRef.current) return;
    const next = { ...editor, active };
    const issue = franchiseAdminProblem(next);
    if (issue || nameConflict) { setError(issue ?? 'This franchise identifier already exists.'); return; }
    busyRef.current = true; setBusy(true); setError(''); clearSearch();
    try {
      const saved = await saveAdminMovieFranchise(next);
      resetEditor(saved);
      await refreshOptions();
    } catch (e) { setError(errorText(e)); }
    finally { busyRef.current = false; setBusy(false); }
  }
  function confirmActivation(active: boolean) {
    if (!editor || dirty || busyRef.current) return;
    Alert.alert(active ? 'Activate franchise?' : 'Deactivate franchise?',
      active ? 'This makes the franchise available to supported app versions.' : 'This hides the franchise from new list creation. Existing lists are retained.', [
        { text: 'Cancel', style: 'cancel' }, { text: active ? 'Activate' : 'Deactivate', onPress: () => { void save(active); } },
      ]);
  }
  const field = (label: string, value: string, onChange: (v: string) => void, maxLength: number, multiline = false) => (
    <View style={styles.field}><AppText variant="formLabel">{label}</AppText>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} maxLength={maxLength} multiline={multiline}
        editable={!busy} style={[styles.input, { color: colors.text, backgroundColor: colors.surface }, multiline && styles.multiline]} />
    </View>
  );
  function movieRow(movie: FranchiseAdminMovie, action?: () => void, actionLabel?: string) {
    return <View key={movie.id} style={[styles.row, { backgroundColor: colors.surface }]}>
      {movie.imageUrl ? <Image source={{ uri: movie.imageUrl }} style={styles.poster} /> : null}
      <View style={styles.flex}><AppText variant="headline">{movie.title}</AppText>
        <AppText variant="metadata">{movie.releaseYear ?? ''}</AppText></View>
      {action ? <Pressable accessibilityRole="button" accessibilityLabel={`${actionLabel} ${movie.title}`} disabled={busy}
        onPress={action} style={styles.action}><AppText variant="action">{actionLabel}</AppText></Pressable> : <AppText variant="metadata">{actionLabel}</AppText>}
    </View>;
  }
  return <View style={styles.section}>
    <AppText variant="sectionTitle">Movie franchises ({franchises.length})</AppText>
    {!editor && error ? <AppText tone="destructive">{error}</AppText> : null}
    {!editor && busy ? <ActivityIndicator /> : null}
    {franchises.length === 0 ? <AppText>No franchises yet.</AppText> : null}
    {franchises.map(option => <Pressable key={option.id} accessibilityRole="button" disabled={busy}
      onPress={() => { void open(option.id); }} style={[styles.row, { backgroundColor: colors.surface }]}>
      <View style={styles.flex}><AppText variant="headline">{option.name}</AppText><AppText variant="metadata">{option.active ? 'Active' : 'Inactive'}</AppText></View>
      <Ionicons name="chevron-forward" size={20} color={colors.tertiaryText} />
    </Pressable>)}
    <PrimaryButton title="Add Movie Franchise" disabled={busy} onPress={() => { void open(); }} />
    <Modal visible={Boolean(editor)} animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
      {editor ? <SafeAreaView style={[styles.flex, { backgroundColor: colors.background }]}>
        <View style={styles.header}><Pressable accessibilityRole="button" accessibilityLabel="Close franchise editor" onPress={close} disabled={busy} style={styles.action}>
          <Ionicons name="chevron-back" size={24} color={colors.text} /></Pressable>
          <AppText variant="headline">{editor.version ? 'Edit Movie Franchise' : 'Add Movie Franchise'}</AppText></View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          {editor.version ? <View style={styles.field}><AppText variant="formLabel">Franchise name (fixed)</AppText><AppText variant="headline">{editor.name}</AppText></View> :
            field('Franchise name', editor.name, name => setEditor(previous => previous && ({ ...previous, name, id: franchiseAdminId(name) })), 100)}
          <AppText variant="metadata">{editor.id || 'Identifier is generated from the name.'}</AppText>
          {field('Description', editor.description, description => setEditor(previous => previous && ({ ...previous, description })), 300, true)}
          <AppText variant="metadata">{editor.active ? 'Active — changes to membership will be live when saved.' : 'Inactive — save before activating.'}</AppText>
          <AppText variant="sectionTitle">Add movies</AppText>
          <TextInput accessibilityLabel="Search TMDB movies" placeholder="Search movies..." placeholderTextColor={colors.tertiaryText}
            value={query} onChangeText={changeQuery} editable={!busy} returnKeyType="search" onSubmitEditing={() => { void runSearch(); }}
            style={[styles.input, { color: colors.text, backgroundColor: colors.surface }]} />
          <PrimaryButton title={searching ? 'Searching...' : 'Search movies'} onPress={() => { void runSearch(); }} disabled={busy || searching || !query.trim()} />
          {searched && !results.length ? <AppText>No movies found.</AppText> : null}
          {results.map(movie => editor.movies.some(m => m.id === movie.id) ? movieRow(movie, undefined, 'Added') : editor.movies.length >= 500 ? movieRow(movie, undefined, 'Limit reached') : movieRow(movie,
            () => setEditor(previous => previous && previous.movies.length < 500 && !previous.movies.some(m => m.id === movie.id) ? { ...previous, movies: [...previous.movies, movie] } : previous), 'Add'))}
          <AppText variant="sectionTitle">Selected movies ({editor.movies.length})</AppText>
          <AppText variant="metadata">Saved members cannot be removed in this editor to protect existing rankings. New selections can be removed before saving.</AppText>
          {editor.movies.map(movie => locked.has(movie.id) ? movieRow(movie, undefined, 'Saved') : movieRow(movie,
            () => setEditor(previous => previous && ({ ...previous, movies: previous.movies.filter(m => m.id !== movie.id) })), 'Remove'))}
          {nameConflict ? <AppText tone="destructive">This identifier already exists.</AppText> : problem ? <AppText variant="metadata">{problem}</AppText> : null}
          {error ? <AppText tone="destructive">{error}</AppText> : null}
          {busy ? <ActivityIndicator /> : null}
          <PrimaryButton title={editor.version ? 'Save changes' : 'Save inactive franchise'} disabled={busy || Boolean(problem) || nameConflict || !dirty}
            onPress={() => { if (editor.active) Alert.alert('Save live changes?', 'These changes apply to the active franchise.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Save', onPress: () => { void save(true); } }]); else void save(false); }} />
          {editor.version ? <PrimaryButton title={editor.active ? 'Deactivate franchise' : 'Activate franchise'} disabled={busy || dirty || Boolean(problem)}
            onPress={() => confirmActivation(!editor.active)} /> : null}
          <PrimaryButton title="Close" onPress={close} disabled={busy} />
        </ScrollView>
      </SafeAreaView> : null}
    </Modal>
  </View>;
}
const styles = StyleSheet.create({
  section: { gap: 12, marginTop: 24 }, flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, minHeight: 52 },
  content: { padding: 20, paddingBottom: 50, gap: 14 }, field: { gap: 8 },
  input: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, minHeight: 50 },
  multiline: { minHeight: 88, textAlignVertical: 'top' },
  row: { padding: 12, borderRadius: 14, minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12 },
  poster: { width: 42, height: 64, borderRadius: 6 }, action: { minHeight: 44, minWidth: 44, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 8 },
});
