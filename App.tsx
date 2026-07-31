import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Platform,
  ScrollView,
  Image,
  BackHandler
} from 'react-native';
import dataJson from './data.json';

export default function App() {
  const [search, setSearch] = useState('');
  const [view, setView] = useState('home'); // 'home', 'author_books', 'book_details'
  const [selectedAuthor, setSelectedAuthor] = useState(null);
  const [selectedBook, setSelectedBook] = useState(null);
  const searchInputRef = useRef(null);

  const labels = dataJson.labels;
  const allData = dataJson.data;

  // Search logic for English and Devanagari
  const suggestions = useMemo(() => {
    const searchLower = search.trim().toLowerCase();
    if (searchLower.length === 0) return [];

    const results = [];
    allData.forEach(authorEntry => {
      const authorEn = authorEntry.author.en.toLowerCase();
      const authorDev = authorEntry.author.dev.toLowerCase();

      // Author search
      if (authorEn.includes(searchLower) || authorDev.includes(searchLower)) {
        results.push({ type: 'author', name: authorEntry.author, data: authorEntry });
      }

      // Book search
      authorEntry.books.forEach(book => {
        const bookEn = book.name.en.toLowerCase();
        const bookDev = book.name.dev.toLowerCase();
        if (bookEn.includes(searchLower) || bookDev.includes(searchLower)) {
          results.push({
            type: 'book',
            name: book.name,
            data: book,
            author: authorEntry.author,
            authorData: authorEntry
          });
        }
      });
    });
    return results;
  }, [search, allData]);

  const openAuthorBooks = (authorEntry) => {
    setSelectedAuthor(authorEntry);
    setView('author_books');
  };

  const openBookDetails = (book, authorEntry, fromAuthorPage = false) => {
    setSelectedBook({ ...book, author: authorEntry.author, authorData: authorEntry, fromAuthorPage });
    setView('book_details');
  };

  const handleBack = () => {
    if (view === 'book_details' && selectedBook?.fromAuthorPage) {
        setView('author_books');
        return true;
    } else if (view !== 'home') {
        setView('home');
        setSearch('');
        return true;
    }
    return false;
  };

  // Hardware Back Button Handling
  useEffect(() => {
    const backAction = () => {
      return handleBack();
    };

    const backHandler = BackHandler.addEventListener(
      'hardwareBackPress',
      backAction,
    );

    return () => backHandler.remove();
  }, [view, selectedBook]);

  const handleSearchPress = () => {
    if (view !== 'home') {
      setView('home');
    }
    // Give a small delay for the view to switch before focusing
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 100);
  };

  // --- RENDERING SCREENS ---

  const renderHome = () => (
    <View style={{ flex: 1 }}>
      <View style={styles.searchSection}>
        <TextInput
          ref={searchInputRef}
          placeholder="अन्वेषयत (देवनागरी / English )"
          placeholderTextColor="#95a5a6"
          value={search}
          onChangeText={setSearch}
          style={styles.input}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')} style={styles.clearButton}>
            <Text style={styles.clearButtonText}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={suggestions}
        keyExtractor={(item, index) => `${item.type}-${index}`}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[styles.item, item.type === 'author' ? styles.authorItem : styles.bookItem]}
            onPress={() => item.type === 'author' ? openAuthorBooks(item.data) : openBookDetails(item.data, item.authorData)}
          >
            <View style={styles.itemContent}>
              <Text style={styles.itemIcon}>{item.type === 'author' ? '👤' : '📕'}</Text>
              <View style={styles.itemContainer}>
                <Text style={styles.itemText}>{item.name.en} / {item.name.dev}</Text>
                {item.type === 'book' && (
                  <Text style={styles.authorSubtitle}>by {item.author.en}</Text>
                )}
              </View>
            </View>
          </TouchableOpacity>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.infoText}>
              {search.trim().length > 0 ? `🙏क्षम्यताम्🙏 "${search}" इत्यस्य किमपि फलम् न प्राप्तम्।` : "रचयित्रा अन्वेषयत(Search by author)\n अथवा \n ग्रन्थेन अन्वेषयत(Search by book)"}
            </Text>
          </View>
        }
      />
    </View>
  );

  const renderAuthorBooks = () => (
    <View style={{ flex: 1 }}>
      <TouchableOpacity onPress={handleBack} style={styles.backButton}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>
      <Text style={styles.pageTitle}>{selectedAuthor.author.en}</Text>
      <Text style={styles.pageSubtitle}>{selectedAuthor.author.dev}</Text>

      <FlatList
        data={selectedAuthor.books}
        keyExtractor={(item, index) => `auth-book-${index}`}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={styles.item}
            onPress={() => openBookDetails(item, selectedAuthor, true)}
          >
            <Text style={styles.itemText}>{item.name.en} ({item.name.dev})</Text>
          </TouchableOpacity>
        )}
      />
    </View>
  );

  const renderBookDetails = () => (
    <ScrollView style={{ flex: 1 }}>
      <TouchableOpacity onPress={handleBack} style={styles.backButton}>
        <Text style={styles.backText}>← Back</Text>
      </TouchableOpacity>

      <View style={styles.detailsCard}>
        <Text style={styles.detailTitle}>{selectedBook.name.en}</Text>
        <Text style={styles.detailTitleDev}>{selectedBook.name.dev}</Text>

        <View style={styles.divider} />

        <TouchableOpacity onPress={() => openAuthorBooks(selectedBook.authorData)}>
            <Text style={styles.detailLabel}>{labels.author}: <Text style={styles.linkText}>{selectedBook.author.en} / {selectedBook.author.dev}</Text></Text>
        </TouchableOpacity>

        <Text style={styles.detailLabel}>{labels.type}: <Text style={styles.detailValue}>{selectedBook.type}</Text></Text>
        <Text style={styles.detailLabel}>{labels.chapter}: <Text style={styles.detailValue}>{selectedBook.chapter}</Text></Text>
        <Text style={styles.detailLabel}>{labels.source}: <Text style={styles.detailValue}>{selectedBook.source || 'N/A'}</Text></Text>
        <Text style={styles.detailLabel}>{labels.hero}: <Text style={styles.detailValue}>{selectedBook.hero || 'N/A'}</Text></Text>
        <Text style={styles.detailLabel}>{labels.heroine}: <Text style={styles.detailValue}>{selectedBook.heroine || 'N/A'}</Text></Text>
      </View>
    </ScrollView>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f5f6fa" />

      {/* Universal Header with Name and Logo/Search Button */}
      <View style={styles.headerBar}>
        <Text style={styles.headerTitle}>ग्रन्थकोशः</Text>
        <TouchableOpacity onPress={handleSearchPress} style={styles.searchLogoButton}>
          <Image
            source={require('./logo.jpeg')}
            style={styles.headerLogo}
            resizeMode="cover"
          />
        </TouchableOpacity>
      </View>

      {view === 'home' && renderHome()}
      {view === 'author_books' && renderAuthorBooks()}
      {view === 'book_details' && renderBookDetails()}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f6fa', paddingTop: Platform.OS === 'android' ? 10 : 0 },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 10,
    backgroundColor: '#fff',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    marginBottom: 5
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  searchLogoButton: {
    padding: 2,
  },
  headerLogo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#3498db'
  },
  searchSection: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
    marginHorizontal: 20, borderRadius: 12, paddingHorizontal: 15, marginVertical: 15,
    elevation: 3, shadowOpacity: 0.1, borderWidth: 1, borderColor: '#dcdde1'
  },
  input: { flex: 1, paddingVertical: 12, fontSize: 16, color: '#2c3e50' },
  clearButton: { padding: 5 },
  clearButtonText: { fontSize: 18, color: '#7f8c8d' },
  item: {
    padding: 15, marginHorizontal: 20, marginBottom: 10, borderRadius: 12,
    backgroundColor: '#fff', elevation: 2, shadowOpacity: 0.05,
  },
  authorItem: { borderLeftWidth: 5, borderLeftColor: '#3498db' },
  bookItem: { borderLeftWidth: 5, borderLeftColor: '#2ecc71' },
  itemContent: { flexDirection: 'row', alignItems: 'center' },
  itemIcon: { fontSize: 22, marginRight: 12 },
  itemContainer: { flex: 1 },
  itemText: { fontSize: 17, color: '#2c3e50', fontWeight: '600' },
  authorSubtitle: { fontSize: 13, color: '#7f8c8d', marginTop: 2 },
  backButton: { marginLeft: 20, marginBottom: 10, padding: 5, marginTop: 10 },
  backText: { color: '#3498db', fontSize: 16, fontWeight: 'bold' },
  pageTitle: { fontSize: 22, fontWeight: 'bold', textAlign: 'center', color: '#2c3e50' },
  pageSubtitle: { fontSize: 18, textAlign: 'center', color: '#7f8c8d', marginBottom: 15 },
  detailsCard: { margin: 20, padding: 20, backgroundColor: '#fff', borderRadius: 15, elevation: 4 },
  detailTitle: { fontSize: 24, fontWeight: 'bold', color: '#2c3e50' },
  detailTitleDev: { fontSize: 20, color: '#7f8c8d', marginBottom: 10 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 15 },
  detailLabel: { fontSize: 16, fontWeight: 'bold', color: '#34495e', marginBottom: 8 },
  detailValue: { fontWeight: 'normal', color: '#7f8c8d' },
  linkText: { color: '#3498db', textDecorationLine: 'underline' },
  emptyContainer: { marginTop: 40, alignItems: 'center', paddingHorizontal: 20 },
  infoText: { color: '#95a5a6', fontSize: 16, textAlign: 'center' }
});
