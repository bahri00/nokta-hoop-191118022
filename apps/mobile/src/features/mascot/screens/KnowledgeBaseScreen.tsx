import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';

import type {
  KnowledgeWikiEntryDetail,
  KnowledgeWikiListItem,
} from '../../../services/wiki';

type KnowledgeBaseScreenProps = {
  entries: KnowledgeWikiListItem[];
  selectedEntry: KnowledgeWikiEntryDetail | null;
  loading: boolean;
  error: string | null;
  query: string;
  onBack: () => void;
  onQueryChange: (value: string) => void;
  onRefresh: () => Promise<void>;
  onSearch: () => Promise<void>;
  onSelect: (slug: string) => Promise<void>;
};

export function KnowledgeBaseScreen({
  entries,
  selectedEntry,
  loading,
  error,
  query,
  onBack,
  onQueryChange,
  onRefresh,
  onSearch,
  onSelect,
}: KnowledgeBaseScreenProps) {
  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <StatusBar style="light" />
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>Geri</Text>
        </Pressable>
        <Text style={styles.eyebrow}>knowledge base</Text>
        <Text style={styles.title}>Mentor notlari</Text>
      </View>

      <View style={styles.toolbar}>
        <TextInput
          onChangeText={onQueryChange}
          onSubmitEditing={() => void onSearch()}
          placeholder="Konu veya anahtar kelime ara"
          placeholderTextColor="#8ca3b8"
          style={styles.searchInput}
          value={query}
        />
        <View style={styles.toolbarActions}>
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={() => void onSearch()}
            style={({ pressed }) => [
              styles.actionButton,
              loading ? styles.disabledButton : null,
              pressed && !loading ? styles.buttonPressed : null,
            ]}
          >
            <Text style={styles.actionButtonText}>Ara</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={() => void onRefresh()}
            style={({ pressed }) => [
              styles.actionButton,
              loading ? styles.disabledButton : null,
              pressed && !loading ? styles.buttonPressed : null,
            ]}
          >
            <Text style={styles.actionButtonText}>
              {loading ? '...' : 'Yenile'}
            </Text>
          </Pressable>
        </View>
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentBody}
        showsVerticalScrollIndicator={false}
      >
        {loading && entries.length === 0 ? (
          <View style={styles.emptyState}>
            <ActivityIndicator color="#7dd3fc" />
            <Text style={styles.emptyText}>Wiki kayitlari yukleniyor...</Text>
          </View>
        ) : null}

        {!loading && entries.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyTitle}>Kayit bulunamadi</Text>
            <Text style={styles.emptyText}>
              Mentor gorusmesi writeback tamamlaninca notlar burada gorunecek.
            </Text>
          </View>
        ) : null}

        {entries.length > 0 ? (
          <View style={styles.list}>
            {entries.map((item) => {
              const selected = selectedEntry?.entry.slug === item.entry.slug;
              return (
                <Pressable
                  key={item.entry.slug}
                  accessibilityRole="button"
                  onPress={() => void onSelect(item.entry.slug)}
                  style={({ pressed }) => [
                    styles.entryCard,
                    selected ? styles.entryCardSelected : null,
                    pressed ? styles.buttonPressed : null,
                  ]}
                >
                  <Text style={styles.entryTitle}>{item.entry.title}</Text>
                  <Text style={styles.entrySummary}>{item.entry.summary}</Text>
                  <Text style={styles.entryMeta}>
                    {item.entry.tags.join(', ') || 'etiket yok'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}

        {selectedEntry ? (
          <View style={styles.detailCard}>
            <Text style={styles.detailTitle}>{selectedEntry.entry.title}</Text>
            <Text style={styles.detailSummary}>{selectedEntry.entry.summary}</Text>
            <Text style={styles.detailMeta}>
              Slug: {selectedEntry.entry.slug}
            </Text>
            <Text style={styles.detailMeta}>
              Kaynaklar: {selectedEntry.entry.sources.length}
            </Text>

            {selectedEntry.entry.sections.map((section) => (
              <View key={section.heading} style={styles.section}>
                <Text style={styles.sectionTitle}>{section.heading}</Text>
                {section.bullets.map((bullet) => (
                  <Text key={`${section.heading}-${bullet}`} style={styles.sectionBullet}>
                    - {bullet}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#07111f',
  },
  header: {
    gap: 5,
    paddingBottom: 12,
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  backButton: {
    alignSelf: 'flex-start',
    paddingVertical: 8,
  },
  backButtonText: {
    color: '#7dd3fc',
    fontSize: 15,
    fontWeight: '900',
  },
  eyebrow: {
    color: '#67e8f9',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  title: {
    color: '#f8fafc',
    fontSize: 28,
    fontWeight: '900',
  },
  toolbar: {
    gap: 10,
    paddingBottom: 10,
    paddingHorizontal: 18,
  },
  searchInput: {
    borderColor: '#295071',
    borderRadius: 10,
    borderWidth: 1,
    color: '#f8fafc',
    minHeight: 46,
    paddingHorizontal: 12,
  },
  toolbarActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    alignItems: 'center',
    backgroundColor: '#13243a',
    borderColor: '#295071',
    borderRadius: 8,
    borderWidth: 1,
    flex: 1,
    justifyContent: 'center',
    minHeight: 42,
  },
  actionButtonText: {
    color: '#bae6fd',
    fontSize: 14,
    fontWeight: '900',
  },
  errorText: {
    color: '#fecaca',
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 8,
    marginHorizontal: 18,
  },
  content: {
    flex: 1,
  },
  contentBody: {
    gap: 12,
    paddingBottom: 18,
    paddingHorizontal: 18,
  },
  emptyState: {
    alignItems: 'center',
    backgroundColor: '#0e1c2e',
    borderColor: '#1f3b54',
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    justifyContent: 'center',
    minHeight: 220,
    padding: 18,
  },
  emptyTitle: {
    color: '#f8fafc',
    fontSize: 18,
    fontWeight: '900',
  },
  emptyText: {
    color: '#b6c5d4',
    fontSize: 14,
    textAlign: 'center',
  },
  list: {
    gap: 8,
  },
  entryCard: {
    backgroundColor: '#0e1c2e',
    borderColor: '#1f3b54',
    borderRadius: 8,
    borderWidth: 1,
    gap: 6,
    padding: 12,
  },
  entryCardSelected: {
    borderColor: '#38bdf8',
    backgroundColor: '#102235',
  },
  entryTitle: {
    color: '#f8fafc',
    fontSize: 16,
    fontWeight: '900',
  },
  entrySummary: {
    color: '#dbeafe',
    fontSize: 13,
    lineHeight: 19,
  },
  entryMeta: {
    color: '#8ca3b8',
    fontSize: 12,
    fontWeight: '800',
  },
  detailCard: {
    backgroundColor: '#0e1c2e',
    borderColor: '#1f3b54',
    borderRadius: 8,
    borderWidth: 1,
    gap: 10,
    padding: 14,
  },
  detailTitle: {
    color: '#f8fafc',
    fontSize: 20,
    fontWeight: '900',
  },
  detailSummary: {
    color: '#e0f2fe',
    fontSize: 14,
    lineHeight: 21,
  },
  detailMeta: {
    color: '#8ca3b8',
    fontSize: 12,
    fontWeight: '800',
  },
  section: {
    gap: 6,
  },
  sectionTitle: {
    color: '#7dd3fc',
    fontSize: 13,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  sectionBullet: {
    color: '#f8fafc',
    fontSize: 14,
    lineHeight: 20,
  },
  disabledButton: {
    opacity: 0.5,
  },
  buttonPressed: {
    opacity: 0.82,
  },
});
