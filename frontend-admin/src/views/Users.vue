<template>
  <div class="users-management">
    <div class="container">
      <div class="page-header">
        <h1>Quản Lý Độc Giả</h1>
      </div>

      <div class="search-section">
        <input
          type="text"
          v-model="searchQuery"
          @input="handleSearch"
          placeholder="Tìm kiếm theo tên, email, mã độc giả..."
          class="form-control"
        />
      </div>

      <div v-if="loading" class="loading">Loading users...</div>

      <div v-else-if="users.length > 0" class="table-responsive">
        <table class="table">
          <thead>
            <tr>
              <th>Mã Độc Giả</th>
              <th>Họ Tên</th>
              <th>Email</th>
              <th>Điện Thoại</th>
              <th>Ngày Đăng Ký</th>
              <th>Trạng Thái</th>
              <th>Hành Động</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in users" :key="user._id">
              <td>{{ user.MaDocGia }}</td>
              <td>
                {{ user.HoLot }} {{ user.Ten }}
                <br>
                <small>{{ user.Phai }}, {{ calculateAge(user.NgaySinh) }} tuổi</small>
              </td>
              <td>{{ user.Email }}</td>
              <td>{{ user.DienThoai }}</td>
              <td>{{ formatDate(user.NgayDangKy) }}</td>
              <td>
                <span :class="['badge', user.isActive ? 'badge-success' : 'badge-danger']">
                  {{ user.isActive ? 'Hoạt động' : 'Tạm khóa' }}
                </span>
              </td>
              <td>
                <button 
                  @click="toggleUserStatus(user._id, user.isActive)"
                  :class="['btn', 'btn-small', user.isActive ? 'btn-warning' : 'btn-success']"
                >
                  {{ user.isActive ? 'Khóa' : 'Mở khóa' }}
                </button>
                <button @click="viewUserDetail(user)" class="btn btn-primary btn-small">
                  Chi tiết
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="no-data">
        <p>Không tìm thấy độc giả nào</p>
      </div>

      <!-- User Detail Modal -->
      <div v-if="showDetailModal" class="modal-overlay" @click="closeDetailModal">
        <div class="modal large-modal" @click.stop>
          <h2>Thông Tin Độc Giả</h2>
          <div v-if="selectedUser" class="user-detail">
            <div class="detail-grid">
              <div class="detail-item">
                <strong>Mã độc giả:</strong>
                <span>{{ selectedUser.MaDocGia }}</span>
              </div>
              <div class="detail-item">
                <strong>Họ tên:</strong>
                <span>{{ selectedUser.HoLot }} {{ selectedUser.Ten }}</span>
              </div>
              <div class="detail-item">
                <strong>Giới tính:</strong>
                <span>{{ selectedUser.Phai }}</span>
              </div>
              <div class="detail-item">
                <strong>Ngày sinh:</strong>
                <span>{{ formatDate(selectedUser.NgaySinh) }}</span>
              </div>
              <div class="detail-item">
                <strong>Email:</strong>
                <span>{{ selectedUser.Email }}</span>
              </div>
              <div class="detail-item">
                <strong>Điện thoại:</strong>
                <span>{{ selectedUser.DienThoai }}</span>
              </div>
              <div class="detail-item full-width">
                <strong>Địa chỉ:</strong>
                <span>{{ selectedUser.DiaChi }}</span>
              </div>
            </div>

            <!-- Borrowing History -->
            <div class="borrowing-history">
              <h3>Lịch Sử Mượn Sách</h3>
              <div v-if="userBorrowHistory.length > 0" class="history-list">
                <div v-for="record in userBorrowHistory" :key="record._id" class="history-item">
                  <div class="book-info">
                    <strong>{{ record.MaSach?.TenSach }}</strong>
                    <span>{{ record.MaSach?.TacGia }}</span>
                  </div>
                  <div class="dates">
                    <small>Mượn: {{ formatDate(record.NgayMuon) }}</small>
                    <small v-if="record.NgayTra">Trả: {{ formatDate(record.NgayTra) }}</small>
                  </div>
                  <span :class="['badge', 'badge-' + getStatusClass(record.TrangThai)]">
                    {{ record.TrangThai }}
                  </span>
                </div>
              </div>
              <div v-else>
                <p>Chưa có lịch sử mượn sách</p>
              </div>
            </div>
          </div>
          <div class="modal-actions">
            <button @click="closeDetailModal" class="btn btn-secondary">Đóng</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, onMounted } from 'vue'
import axios from 'axios'

export default {
  name: 'Users',
  setup() {
    const users = ref([])
    const userBorrowHistory = ref([])
    const loading = ref(false)
    const searchQuery = ref('')
    const showDetailModal = ref(false)
    const selectedUser = ref(null)

    const loadUsers = async () => {
      loading.value = true
      try {
        const params = searchQuery.value ? { search: searchQuery.value } : {}
        const response = await axios.get('/users/readers', { params })
        users.value = response.data.readers
      } catch (error) {
        console.error('Load users error:', error)
      } finally {
        loading.value = false
      }
    }

    const handleSearch = () => {
      clearTimeout(window.searchTimeout)
      window.searchTimeout = setTimeout(loadUsers, 500)
    }

    const toggleUserStatus = async (userId, currentStatus) => {
      const action = currentStatus ? 'khóa' : 'mở khóa'
      if (confirm(`Bạn có chắc muốn ${action} tài khoản này?`)) {
        try {
          await axios.put(`/users/readers/${userId}/status`)
          loadUsers()
        } catch (error) {
          alert(`Có lỗi khi ${action} tài khoản`)
        }
      }
    }

    const viewUserDetail = async (user) => {
      selectedUser.value = user
      showDetailModal.value = true
      
      // Load user's borrowing history
      try {
        // This would need to be implemented in backend
        userBorrowHistory.value = []
      } catch (error) {
        console.error('Load user history error:', error)
      }
    }

    const closeDetailModal = () => {
      showDetailModal.value = false
      selectedUser.value = null
      userBorrowHistory.value = []
    }

    const calculateAge = (birthDate) => {
      const today = new Date()
      const birth = new Date(birthDate)
      let age = today.getFullYear() - birth.getFullYear()
      const monthDiff = today.getMonth() - birth.getMonth()
      
      if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
        age--
      }
      
      return age
    }

    const formatDate = (dateString) => {
      return new Date(dateString).toLocaleDateString('vi-VN')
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

    onMounted(() => {
      loadUsers()
    })

    return {
      users,
      userBorrowHistory,
      loading,
      searchQuery,
      showDetailModal,
      selectedUser,
      loadUsers,
      handleSearch,
      toggleUserStatus,
      viewUserDetail,
      closeDetailModal,
      calculateAge,
      formatDate,
      getStatusClass
    }
  }
}
</script>

<style scoped>
.search-section {
  margin-bottom: 2rem;
}

.search-section .form-control {
  max-width: 400px;
}

.large-modal {
  max-width: 800px;
  max-height: 90vh;
  overflow-y: auto;
}

.user-detail {
  margin: 1rem 0;
}

.detail-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 2rem;
}

.detail-item {
  display: flex;
  justify-content: space-between;
  padding: 0.5rem 0;
  border-bottom: 1px solid #eee;
}

.detail-item.full-width {
  grid-column: 1 / -1;
}

.borrowing-history h3 {
  margin-bottom: 1rem;
  color: #333;
}

.history-list {
  max-height: 300px;
  overflow-y: auto;
}

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0.75rem;
  border: 1px solid #eee;
  border-radius: 4px;
  margin-bottom: 0.5rem;
}

.book-info {
  flex: 1;
}

.book-info strong {
  display: block;
  margin-bottom: 0.25rem;
}

.dates {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-right: 1rem;
}

.modal-actions {
  text-align: right;
  margin-top: 2rem;
}

@media (max-width: 768px) {
  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>