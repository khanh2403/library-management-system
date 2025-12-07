<template>
  <div class="my-books">
    <div class="container">
      <div class="page-header">
        <h1>Sách Của Tôi</h1>
        <p>Quản lý lịch sử mượn sách của bạn</p>
      </div>

      <!-- Filter Tabs -->
      <div class="filter-tabs">
        <button 
          v-for="status in statusFilters" 
          :key="status.value"
          @click="selectedStatus = status.value; loadHistory()"
          :class="['tab-btn', { active: selectedStatus === status.value }]"
        >
          {{ status.label }}
        </button>
      </div>

      <!-- Loading -->
      <div v-if="loading" class="loading">Loading your books...</div>

      <!-- Books List -->
      <div v-else-if="borrowHistory.length > 0" class="books-list">
        <div v-for="record in borrowHistory" :key="record._id" class="book-record">
          <div class="record-header">
            <div class="book-title">
              <h3>{{ record.MaSach?.TenSach }}</h3>
              <p class="book-author">Tác giả: {{ record.MaSach?.TacGia }}</p>
            </div>
            <div class="record-status">
              <span :class="['status-badge', getStatusClass(record.TrangThai)]">
                {{ record.TrangThai }}
              </span>
            </div>
          </div>

          <div class="record-details">
            <div class="detail-grid">
              <div class="detail-item">
                <strong>Ngày mượn:</strong>
                <span>{{ formatDate(record.NgayMuon) }}</span>
              </div>
              <div class="detail-item">
                <strong>Ngày phải trả:</strong>
                <span>{{ formatDate(record.NgayPhaiTra) }}</span>
              </div>
              <div v-if="record.NgayTra" class="detail-item">
                <strong>Ngày trả:</strong>
                <span>{{ formatDate(record.NgayTra) }}</span>
              </div>
              <div v-if="record.PhiPhat > 0" class="detail-item">
                <strong>Phí phạt:</strong>
                <span class="fine">{{ formatPrice(record.PhiPhat) }} VNĐ</span>
              </div>
            </div>

            <div v-if="record.GhiChu" class="note">
              <strong>Ghi chú:</strong> {{ record.GhiChu }}
            </div>

            <div v-if="record.LyDoTuChoi" class="rejection-reason">
              <strong>Lý do từ chối:</strong> {{ record.LyDoTuChoi }}
            </div>

            <!-- Days remaining or overdue -->
            <div v-if="record.TrangThai === 'Đang mượn'" class="time-info">
              <span v-if="getDaysRemaining(record.NgayPhaiTra) > 0" class="days-remaining">
                Còn {{ getDaysRemaining(record.NgayPhaiTra) }} ngày
              </span>
              <span v-else class="overdue">
                Quá hạn {{ Math.abs(getDaysRemaining(record.NgayPhaiTra)) }} ngày
              </span>
            </div>

            <!-- Actions -->
            <div v-if="record.TrangThai === 'Chờ duyệt'" class="record-actions">
              <button 
                @click="cancelRequest(record._id)"
                :disabled="canceling"
                class="btn btn-danger btn-small"
              >
                {{ canceling ? 'Hủy...' : 'Hủy yêu cầu' }}
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- No Records -->
      <div v-else-if="!loading" class="no-records">
        <div class="empty-state">
          <div class="empty-icon">📚</div>
          <h3>Chưa có lịch sử mượn sách</h3>
          <p>Hãy bắt đầu khám phá thư viện và mượn sách yêu thích của bạn!</p>
          <router-link to="/books" class="btn btn-primary">Tìm sách ngay</router-link>
        </div>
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

      <!-- Success/Error Messages -->
      <div v-if="message" :class="['alert', message.type === 'success' ? 'alert-success' : 'alert-danger']">
        {{ message.text }}
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import axios from 'axios'

export default {
  name: 'MyBooks',
  setup() {
    const borrowHistory = ref([])
    const loading = ref(false)
    const canceling = ref(false)
    const selectedStatus = ref('')
    const pagination = ref(null)
    const message = ref(null)
    const currentPage = ref(1)

    const statusFilters = [
      { value: '', label: 'Tất cả' },
      { value: 'Chờ duyệt', label: 'Chờ duyệt' },
      { value: 'Đang mượn', label: 'Đang mượn' },
      { value: 'Đã trả', label: 'Đã trả' },
      { value: 'Quá hạn', label: 'Quá hạn' },
      { value: 'Từ chối', label: 'Từ chối' }
    ]

    const loadHistory = async (page = 1) => {
      loading.value = true
      
      try {
        const params = {
          page,
          limit: 10
        }
        
        if (selectedStatus.value) {
          params.status = selectedStatus.value
        }

        const response = await axios.get('/borrowing/my-history', { params })
        borrowHistory.value = response.data.borrowHistory
        pagination.value = response.data.pagination
        currentPage.value = page

      } catch (error) {
        console.error('Load history error:', error)
        showMessage('Có lỗi khi tải lịch sử mượn sách', 'error')
      } finally {
        loading.value = false
      }
    }

    const cancelRequest = async (recordId) => {
      if (!confirm('Bạn có chắc chắn muốn hủy yêu cầu mượn sách này?')) {
        return
      }

      canceling.value = true
      
      try {
        await axios.delete(`/borrowing/cancel/${recordId}`)
        showMessage('Hủy yêu cầu thành công', 'success')
        loadHistory(currentPage.value)
      } catch (error) {
        console.error('Cancel request error:', error)
        showMessage('Có lỗi khi hủy yêu cầu', 'error')
      } finally {
        canceling.value = false
      }
    }

    const changePage = (page) => {
      if (page >= 1 && page <= pagination.value.totalPages) {
        loadHistory(page)
      }
    }

    const showMessage = (text, type) => {
      message.value = { text, type }
      setTimeout(() => {
        message.value = null
      }, 5000)
    }

    const getStatusClass = (status) => {
      const classes = {
        'Chờ duyệt': 'warning',
        'Đang mượn': 'primary',
        'Đã trả': 'success',
        'Quá hạn': 'danger',
        'Từ chối': 'danger'
      }
      return classes[status] || 'secondary'
    }

    const getDaysRemaining = (dueDate) => {
      const now = new Date()
      const due = new Date(dueDate)
      const diffTime = due - now
      return Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    }

    const formatDate = (dateString) => {
      if (!dateString) return ''
      return new Date(dateString).toLocaleDateString('vi-VN')
    }

    const formatPrice = (price) => {
      return new Intl.NumberFormat('vi-VN').format(price)
    }

    onMounted(() => {
      loadHistory()
    })

    return {
      borrowHistory,
      loading,
      canceling,
      selectedStatus,
      statusFilters,
      pagination,
      message,
      loadHistory,
      cancelRequest,
      changePage,
      getStatusClass,
      getDaysRemaining,
      formatDate,
      formatPrice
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

.filter-tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 2rem;
  flex-wrap: wrap;
  justify-content: center;
}

.tab-btn {
  padding: 0.5rem 1rem;
  border: 1px solid #ddd;
  background: white;
  color: #666;
  border-radius: 20px;
  cursor: pointer;
  transition: all 0.3s;
}

.tab-btn.active {
  background-color: #007bff;
  color: white;
  border-color: #007bff;
}

.tab-btn:hover {
  background-color: #f8f9fa;
}

.tab-btn.active:hover {
  background-color: #0056b3;
}

.books-list {
  space-y: 1rem;
}

.book-record {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
  margin-bottom: 1rem;
  overflow: hidden;
}

.record-header {
  padding: 1.5rem;
  border-bottom: 1px solid #eee;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.book-title h3 {
  margin: 0 0 0.5rem 0;
  color: #333;
}

.book-author {
  margin: 0;
  color: #666;
  font-size: 0.9rem;
}

.status-badge {
  padding: 4px 12px;
  border-radius: 12px;
  font-size: 0.85rem;
  font-weight: bold;
}

.status-badge.warning { background-color: #fff3cd; color: #856404; }
.status-badge.primary { background-color: #cce7ff; color: #004085; }
.status-badge.success { background-color: #d4edda; color: #155724; }
.status-badge.danger { background-color: #f8d7da; color: #721c24; }

.record-details {
  padding: 1.5rem;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 1rem;
  margin-bottom: 1rem;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  padding: 0.25rem 0;
}

.fine {
  color: #dc3545;
  font-weight: bold;
}

.note,
.rejection-reason {
  margin: 1rem 0;
  padding: 1rem;
  background-color: #f8f9fa;
  border-radius: 4px;
  border-left: 4px solid #007bff;
}

.rejection-reason {
  border-left-color: #dc3545;
}

.time-info {
  margin: 1rem 0;
}

.days-remaining {
  color: #28a745;
  font-weight: bold;
}

.overdue {
  color: #dc3545;
  font-weight: bold;
}

.record-actions {
  margin-top: 1rem;
  text-align: right;
}

.btn-small {
  padding: 0.4rem 0.8rem;
  font-size: 0.85rem;
}

.empty-state {
  text-align: center;
  padding: 3rem;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.empty-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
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

@media (max-width: 768px) {
  .record-header {
    flex-direction: column;
    gap: 1rem;
  }
  
  .detail-grid {
    grid-template-columns: 1fr;
  }
  
  .filter-tabs {
    justify-content: flex-start;
  }
}
</style>