import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import Screen from '../../../components/common/Screen';
import Loader from '../../../components/common/Loader';
import AdminHeader from '../../admin/components/AdminHeader';
import { Message, SecondaryButton, styles } from '../components/AiUi';
import { useAiHistory, useAiScope } from '../hooks/useAiQuestions';
import { errorMessage } from '../utils';

export default function AiQuestionHistoryScreen({ navigation }) {
  const { admin } = useAiScope();
  const query = useAiHistory();
  if (!admin)
    return (
      <Screen>
        <Message error>
          AI questions are available to administrators only.
        </Message>
      </Screen>
    );
  return (
    <Screen>
      <StatusBar style="dark" />
      <View style={[styles.flex, { gap: 16 }]}>
        <AdminHeader
          title="AI history"
          subtitle="Resume drafts and check background processing."
          onBack={navigation.goBack}
          actionLabel="New"
          onAction={() => navigation.navigate('AiQuestions')}
        />
        {query.isPending ? (
          <Loader message="Loading AI jobs…" />
        ) : (
          <>
            {query.error && (
              <>
                <Message error>{errorMessage(query.error)}</Message>
                <SecondaryButton label="Retry" onPress={query.refetch} />
              </>
            )}
            <FlatList
              data={query.data || []}
              keyExtractor={(job) => job._id}
              contentContainerStyle={styles.content}
              refreshControl={
                <RefreshControl
                  refreshing={query.isFetching && !query.isPending}
                  onRefresh={query.refetch}
                />
              }
              ListEmptyComponent={
                <Text style={styles.hint}>
                  No AI jobs yet. Create your first scan or generation.
                </Text>
              }
              ListHeaderComponent={
                <Text style={styles.hint}>
                  Your 30 most recent jobs. Completed drafts are stored on the
                  server.
                </Text>
              }
              renderItem={({ item }) => (
                <Pressable
                  accessibilityRole="button"
                  onPress={() =>
                    navigation.navigate('AiQuestionReview', { jobId: item._id })
                  }
                  style={styles.card}
                >
                  <Text style={styles.heading}>{item.settings.topic}</Text>
                  <Text style={styles.text}>
                    {item.settings.subjectName} → {item.settings.chapterName}
                  </Text>
                  <Text style={styles.hint}>
                    {item.mode === 'scan' ? 'Scan' : 'Generate'} · {item.status}{' '}
                    · {new Date(item.createdAt).toLocaleString()}
                  </Text>
                  {item.error && <Message error>{item.error}</Message>}
                  <Text style={styles.text}>Open drafts →</Text>
                </Pressable>
              )}
            />
          </>
        )}
      </View>
    </Screen>
  );
}
