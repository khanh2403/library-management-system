<template>
  <div class="book-detail">
    <div class="container">
      <div v-if="loading" class="loading">Loading book details...</div>
      
      <div v-else-if="book" class="book-content">
        <div class="book-header">
          <div class="book-image-large">
            <img 
              v-if="book.HinhAnh" 
              :src="getImageUrl(book.HinhAnh)" 
              :alt="book.TenSach"
              class="book-cover-large"
            />
            <div v-else class="book-placeholder">📖</div>
          </div>
          <div class="book-info">
            <h1>{{ book.TenSach }}</h1>
            <p class="book-author">Tác giả: {{ book.TacGia }}</p>
            <p class="book-category">Thể loại: {{ book.TheLoai }}</p>
            <p class="book-publisher">Nhà xuất bản: {{ book.MaNXB?.TenNXB }}</p>
            <p class="book-year">Năm xuất bản: {{ book.NamXuatBan }}</p>
            
            <div class="availability">
              <span 
                :class="['status-badge', book.SoQuyenHienTai > 0 ? 'available' : 'unavailable']"
              >
                {{ book.SoQuyenHienTai > 0 ? `Còn ${book.SoQuyenHienTai}/${book.SoQuyen} cuốn` : 'Hết sách' }}
              </span>
            </div>

            <div v-if="isAuthenticated" class="borrow-section">
              <div v-if="borrowMessage" :class="['alert', borrowMessage.type === 'success' ? 'alert-success' : 'alert-danger']">
                {{ borrowMessage.text }}
              </div>
              
              <button 
                v-if="book.SoQuyenHienTai > 0 && !hasPendingRequest"
                @click="requestBorrow"
                :disabled="borrowing"
                class="btn btn-success"
              >
                {{ borrowing ? 'Đang gửi yêu cầu...' : 'Đăng Ký Mượn' }}
              </button>
              
              <div v-else-if="hasPendingRequest" class="pending-notice">
                <span class="badge badge-warning">Bạn đã có yêu cầu mượn sách này</span>
              </div>
              
              <div v-else class="unavailable-notice">
                <span class="badge badge-danger">Sách hiện không có sẵn</span>
              </div>
            </div>
            
            <div v-else class="login-prompt">
              <p>Vui lòng <router-link to="/login">đăng nhập</router-link> để mượn sách.</p>
            </div>
          </div>
        </div>

        <div v-if="book.MoTa" class="book-description">
          <h3>Mô tả</h3>
          <p>{{ book.MoTa }}</p>
        </div>

        <div class="book-details">
          <h3>Thông tin chi tiết</h3>
          <div class="details-grid">
            <div class="detail-item">
              <strong>Mã sách:</strong> {{ book.MaSach }}
            </div>
            <div class="detail-item">
              <strong>Nguồn gốc:</strong> {{ book.NguonGoc || 'Mua' }}
            </div>
            <div class="detail-item">
              <strong>Tổng số quyển:</strong> {{ book.SoQuyen }}
            </div>
            <div class="detail-item">
              <strong>Số quyển hiện tại:</strong> {{ book.SoQuyenHienTai }}
            </div>
          </div>
        </div>
      </div>
      
      <div v-else class="not-found">
        <h2>Không tìm thấy sách</h2>
        <p>Sách bạn tìm không tồn tại hoặc đã bị xóa.</p>
        <router-link to="/books" class="btn btn-primary">Quay lại danh sách</router-link>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import axios from 'axios'

export default {
  name: 'BookDetail',
  setup() {
    const route = useRoute()
    const authStore = useAuthStore()
    
    const book = ref(null)
    const loading = ref(true)
    const borrowing = ref(false)
    const borrowMessage = ref(null)
    const hasPendingRequest = ref(false)
    
    const isAuthenticated = computed(() => authStore.isAuthenticated)

    const loadBook = async () => {
      try {
        const response = await axios.get(`/books/${route.params.id}`)
        book.value = response.data
        
        // Check if user has pending request for this book
        if (isAuthenticated.value) {
          await checkPendingRequest()
        }
      } catch (error) {
        console.error('Load book error:', error)
      } finally {
        loading.value = false
      }
    }

    const checkPendingRequest = async () => {
      try {
        const response = await axios.get('/borrowing/my-history', {
          params: { status: 'Chờ duyệt', limit: 100 }
        })
        
        hasPendingRequest.value = response.data.borrowHistory.some(
          record => record.MaSach._id === route.params.id
        )
      } catch (error) {
        console.error('Check pending request error:', error)
      }
    }

    const requestBorrow = async () => {
      borrowing.value = true
      borrowMessage.value = null
      
      try {
        await axios.post('/borrowing/request', {
          MaSach: route.params.id,
          GhiChu: ''
        })
        
        borrowMessage.value = {
          type: 'success',
          text: 'Yêu cầu mượn sách đã được gửi thành công! Vui lòng chờ quản lý duyệt.'
        }
        hasPendingRequest.value = true
        
      } catch (error) {
        borrowMessage.value = {
          type: 'error',
          text: error.response?.data?.error || 'Có lỗi xảy ra khi gửi yêu cầu'
        }
      } finally {
        borrowing.value = false
      }
    }

    const getImageUrl = (filename) => {
      if (!filename) return ''
      return `http://localhost:3000/api/uploads/${encodeURIComponent(filename)}`
    }

    onMounted(() => {
      loadBook()
    })

    return {
      book,
      loading,
      borrowing,
      borrowMessage,
      hasPendingRequest,
      isAuthenticated,
      requestBorrow,
      getImageUrl
    }
  }
}
</script>

<style scoped>
.book-header {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 2rem;
  margin-bottom: 2rem;
  background: white;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

@media (max-width: 768px) {
  .book-header {
    grid-template-columns: 1fr;
    text-align: center;
  }
}

.book-image-large {
  height: 400px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  position: relative;
  background: #f5f5f5;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.book-cover-large {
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

.book-info h1 {
  margin-bottom: 1rem;
  color: #333;
  font-size: 2rem;
}

.book-info p {
  margin-bottom: 0.5rem;
  color: #666;
}

.availability {
  margin: 1rem 0;
}

.status-badge {
  padding: 8px 16px;
  border-radius: 20px;
  font-weight: bold;
  font-size: 0.9rem;
}

.status-badge.available {
  background-color: #d4edda;
  color: #155724;
}

.status-badge.unavailable {
  background-color: #f8d7da;
  color: #721c24;
}

.borrow-section {
  margin-top: 2rem;
}

.pending-notice,
.unavailable-notice {
  margin-top: 1rem;
}

.login-prompt {
  margin-top: 2rem;
  padding: 1rem;
  background-color: #e9ecef;
  border-radius: 4px;
}

.login-prompt a {
  color: #007bff;
  text-decoration: none;
}

.book-description,
.book-details {
  background: white;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  margin-bottom: 2rem;
}

.book-description h3,
.book-details h3 {
  margin-bottom: 1rem;
  color: #333;
}

.details-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 1rem;
}

.detail-item {
  padding: 0.5rem 0;
  border-bottom: 1px solid #eee;
}

.not-found {
  text-align: center;
  padding: 3rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}
</style>