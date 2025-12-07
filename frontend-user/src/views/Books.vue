<template>
  <div class="books">
    <div class="container">
      <div class="page-header">
        <h1>Tìm Kiếm Sách</h1>
        <p>Khám phá kho sách phong phú của thư viện</p>
      </div>

      <!-- Search and Filter -->
      <div class="search-section">
        <div class="search-form">
          <div class="search-input">
            <input
              type="text"
              v-model="searchQuery"
              @input="handleSearch"
              placeholder="Tìm kiếm theo tên sách, tác giả..."
              class="form-control"
            />
          </div>
          <div class="filter-controls">
            <select v-model="selectedCategory" @change="handleSearch" class="form-control">
              <option value="">Tất cả thể loại</option>
              <option v-for="category in categories" :key="category" :value="category">
                {{ category }}
              </option>
            </select>
          </div>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Searching books...</div>

      <!-- Books Grid -->
      <div v-else-if="books.length > 0" class="books-grid">
        <div v-for="book in books" :key="book._id" class="book-card">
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
            <p class="book-author">Đác tả: {{ book.TacGia }}</p>
            <p class="book-category">{{ book.TheLoai }}</p>
            <p class="book-publisher">NXB: {{ book.MaNXB?.TenNXB }}</p>
            <div class="book-meta">
              <span 
                :class="['book-status', book.SoQuyenHienTai > 0 ? 'available' : 'unavailable']"
              >
                {{ book.SoQuyenHienTai > 0 ? `Còn ${book.SoQuyenHienTai} cuốn` : 'Hết sách' }}
              </span>
            </div>
            <div class="book-actions">
              <router-link :to="`/books/${book._id}`" class="btn btn-primary">
                Xem Chi Tiết
              </router-link>
            </div>
          </div>
        </div>
      </div>

      <!-- No Results -->
      <div v-else-if="!loading && searchPerformed" class="no-results">
        <p>Không tìm thấy sách nào phù hợp với tìm kiếm của bạn.</p>
      </div>

      <!-- Pagination -->
      <div v-if="pagination && pagination.totalPages > 1" class="pagination">
        <button 
          @click="changePage(pagination.currentPage - 1)"
          :disabled="!pagination.hasPrev"
          class="btn"
        >
          Trước
        </button>
        
        <span class="page-info">
          Trang {{ pagination.currentPage }} / {{ pagination.totalPages }}
        </span>
        
        <button 
          @click="changePage(pagination.currentPage + 1)"
          :disabled="!pagination.hasNext"
          class="btn"
        >
          Tiếp
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import axios from 'axios'

export default {
  name: 'Books',
  setup() {
    const books = ref([])
    const loading = ref(false)
    const searchQuery = ref('')
    const selectedCategory = ref('')
    const categories = ref([])
    const pagination = ref(null)
    const searchPerformed = ref(false)
    const currentPage = ref(1)

    let searchTimeout = null

    const loadBooks = async (page = 1) => {
      loading.value = true
      
      try {
        const params = {
          page,
          limit: 12
        }
        
        if (searchQuery.value) {
          params.search = searchQuery.value
        }
        
        if (selectedCategory.value) {
          params.theLoai = selectedCategory.value
        }

        const response = await axios.get('/books', { params })
        books.value = response.data.books
        pagination.value = response.data.pagination
        currentPage.value = page
        searchPerformed.value = true

        // Extract unique categories
        const allCategories = new Set()
        response.data.books.forEach(book => {
          if (book.TheLoai) {
            allCategories.add(book.TheLoai)
          }
        })
        categories.value = Array.from(allCategories)

      } catch (error) {
        console.error('Load books error:', error)
      } finally {
        loading.value = false
      }
    }

    const handleSearch = () => {
      if (searchTimeout) {
        clearTimeout(searchTimeout)
      }
      
      searchTimeout = setTimeout(() => {
        currentPage.value = 1
        loadBooks(1)
      }, 500)
    }

    const changePage = (page) => {
      if (page >= 1 && page <= pagination.value.totalPages) {
        loadBooks(page)
      }
    }

    const getImageUrl = (filename) => {
      if (!filename) return ''
      return `http://localhost:3000/api/uploads/${encodeURIComponent(filename)}`
    }

    onMounted(() => {
      loadBooks(1)
    })

    return {
      books,
      loading,
      searchQuery,
      selectedCategory,
      categories,
      pagination,
      searchPerformed,
      handleSearch,
      changePage,
      getImageUrl
    }
  }
}
</script>

<style scoped>
.page-header {
  text-align: center;
  margin-bottom: 2rem;
}

.page-header h1 {
  margin-bottom: 0.5rem;
  color: #333;
}

.search-section {
  background: white;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  margin-bottom: 2rem;
}

.search-form {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 1rem;
  align-items: end;
}

@media (max-width: 768px) {
  .search-form {
    grid-template-columns: 1fr;
  }
}

.books-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
  gap: 2rem;
  margin-bottom: 2rem;
}

.book-card {
  background: white;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  transition: transform 0.3s, box-shadow 0.3s;
}

.book-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.15);
}

.book-image {
  height: 320px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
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
  font-size: 3rem;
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
}

.book-author,
.book-category,
.book-publisher {
  margin-bottom: 0.3rem;
  color: #666;
  font-size: 0.9rem;
}

.book-meta {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  margin: 1rem 0;
}

.book-status {
  font-size: 0.85rem;
  padding: 2px 8px;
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

.book-actions {
  text-align: center;
}

.no-results {
  text-align: center;
  padding: 3rem;
  color: #666;
}

.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 1rem;
  margin-top: 2rem;
}

.page-info {
  padding: 0 1rem;
  color: #666;
}
</style>