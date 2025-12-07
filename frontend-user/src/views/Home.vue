<template>
  <div class="home">
    <section class="hero">
      <div class="hero-overlay">
        <div class="container hero-content">
          <h1>Chào Mừng Đến Với Thư Viện</h1>
          <p>Khám phá kho tàng tri thức với hàng ngàn đầu sách phong phú</p>
          <router-link to="/books" class="btn btn-primary">Tìm Sách Ngay</router-link>
        </div>
      </div>
    </section>

    <div class="container">
      <section class="featured-books">
        <h2>Sách Nổi Bật</h2>
        <div v-if="loading" class="loading">Đang tải sách...</div>
        <div v-else-if="books.length > 0" class="books-grid">
          <div v-for="book in books" :key="book._id" class="book-card">
            <router-link :to="`/books/${book._id}`" class="book-link">
              <div class="book-image">
                <img 
                  v-if="book.HinhAnh" 
                  :src="getImageUrl(book.HinhAnh)" 
                  :alt="book.TenSach"
                  class="book-cover"
                />
                <div v-else class="book-placeholder">📖</div>
              </div>
              <div class="book-info">
                <h3 class="book-title">{{ book.TenSach }}</h3>
                <p class="book-author">Tác giả: {{ book.TacGia }}</p>
                <p class="book-category">{{ book.TheLoai }}</p>
                <div class="book-meta">
                  <span 
                    :class="['book-status', book.SoQuyenHienTai > 0 ? 'available' : 'unavailable']"
                  >
                    {{ book.SoQuyenHienTai > 0 ? `Còn ${book.SoQuyenHienTai} cuốn` : 'Hết sách' }}
                  </span>
                </div>
              </div>
            </router-link>
          </div>
        </div>
      </section>

      <section class="stats" v-if="stats">
        <h2>Thống Kê Thư Viện</h2>
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-number">{{ stats.totalBooks || 0 }}</div>
            <div class="stat-label">Đầu Sách</div>
          </div>
          <div class="stat-item">
            <div class="stat-number">{{ stats.totalReaders || 0 }}</div>
            <div class="stat-label">Độc Giả</div>
          </div>
          <div class="stat-item">
            <div class="stat-number">{{ stats.activeBorrows || 0 }}</div>
            <div class="stat-label">Đang Mượn</div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import axios from 'axios'

export default {
  name: 'Home',
  setup() {
    const stats = ref(null)
    const books = ref([])
    const loading = ref(false)

    const loadStats = async () => {
      try {
        const response = await axios.get('/stats')
        stats.value = response.data
      } catch (error) {
        console.error('Load stats error:', error)
        // Fallback values if API fails
        stats.value = {
          totalBooks: 0,
          totalReaders: 0,
          activeBorrows: 0
        }
      }
    }

    const loadBooks = async () => {
      loading.value = true
      try {
        const response = await axios.get('/books', { 
          params: { limit: 6 } 
        })
        books.value = response.data.books
      } catch (error) {
        console.error('Load books error:', error)
      } finally {
        loading.value = false
      }
    }

    const getImageUrl = (filename) => {
      if (!filename) return ''
      return `http://localhost:3000/api/uploads/${encodeURIComponent(filename)}`
    }

    onMounted(() => {
      loadStats()
      loadBooks()
    })

    return {
      stats,
      books,
      loading,
      getImageUrl
    }
  }
}
</script>

<style scoped>
.hero {
  width: 100vw;
  margin-left: calc(-50vw + 50%);
  height: 500px;
  background-image: linear-gradient(rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.5)), url('http://localhost:3000/api/img/thư viện.jpg');
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  position: relative;
  margin-bottom: 3rem;
}

.hero-overlay {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.hero-content {
  text-align: center;
  color: white;
  z-index: 1;
}

.hero h1 {
  font-size: 3rem;
  margin-bottom: 1rem;
  font-weight: bold;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
}

.hero p {
  font-size: 1.2rem;
  margin-bottom: 2rem;
  opacity: 0.9;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.8);
}

.featured-books {
  margin: 3rem 0;
}

.featured-books h2 {
  text-align: center;
  margin-bottom: 2rem;
  color: #333;
  font-size: 2rem;
}

.books-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 2rem;
}

.book-card {
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  transition: transform 0.3s, box-shadow 0.3s;
}

.book-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 4px 16px rgba(0,0,0,0.15);
}

.book-link {
  text-decoration: none;
  color: inherit;
  display: block;
}

.book-image {
  height: 320px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background: #f5f5f5;
}

.book-cover {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}

.book-placeholder {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 4rem;
}

.book-info {
  padding: 1.5rem;
}

.book-title {
  font-size: 1.1rem;
  font-weight: bold;
  margin-bottom: 0.5rem;
  color: #333;
  line-height: 1.3;
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

.book-author,
.book-category {
  margin-bottom: 0.3rem;
  color: #666;
  font-size: 0.9rem;
}

.book-meta {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin-top: 1rem;
}

.book-status {
  font-size: 0.85rem;
  padding: 3px 10px;
  border-radius: 12px;
}

.book-status.available {
  background-color: #d4edda;
  color: #155724;
}

.book-status.unavailable {
  background-color: #f8d7da;
  color: #721c24;
}

.loading {
  text-align: center;
  padding: 3rem;
  color: #666;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 2rem;
  margin: 3rem 0;
}

.feature-card {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  text-align: center;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
  transition: transform 0.3s;
}

.feature-card:hover {
  transform: translateY(-5px);
}

.feature-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.feature-card h3 {
  margin-bottom: 1rem;
  color: #333;
}

.stats {
  margin-top: 3rem;
  text-align: center;
}

.stats h2 {
  margin-bottom: 2rem;
  color: #333;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 2rem;
}

.stat-item {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.stat-number {
  font-size: 2.5rem;
  font-weight: bold;
  color: #007bff;
  margin-bottom: 0.5rem;
}

.stat-label {
  color: #666;
  font-size: 1rem;
}
</style>