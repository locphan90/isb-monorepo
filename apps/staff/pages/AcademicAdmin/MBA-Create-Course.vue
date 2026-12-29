<!--
  Academic Admin > Create Course
  Nhập khóa theo QUÝ (vd 2026Q4), không nhập ngày: khóa kéo dài cả quý (start_date / end_date = ngày đầu / cuối quý).
  Tên khóa (course_name) theo quy tắc của từng domain (data/transformers/courseRules.js):
    - MBA, EAP: <mã môn>_<quý>_<chữ cái đầu của PROGRAM><số thứ tự>, vd BAP_Q426_T1 (Talent), BAP_Q426_P1 (PSO). Số do DB cấp, tăng dần nếu trùng.
      Program = tên chương trình trong domain (PSO / Talent), KHÔNG phải tên domain. Lấy từ môn học; môn cũ lưu tên domain trong cột prg
      thì không dùng được, khi đó chọn program của lớp ngay trên form.
    - WSU và domain chưa có quy tắc: nhập tay ô Class, vd AB_Q426_T1.
  Rate: danh sách Rate hợp lệ tra theo loại môn (Type của môn học) và quý trong bảng Rate (Rates). Các giai đoạn Rate được phép trùng nhau nên có thể chọn
  NHIỀU Rate (chỉ có một Rate thì chọn sẵn); server chụp lại số tiền khi tạo khóa. Rate chọn đầu tiên là Rate mặc định ở từng dòng giảng viên.
  Giảng viên: ở form tạo khóa chỉ có MỘT ô combobox chọn giảng viên, đặt ngay sau ô Program (thêm giảng viên khác cũng làm ở Edit). Tất cả ô nhập nằm trên MỘT dòng (tự xuống dòng khi màn hình hẹp). Các thông tin còn lại (Role, Rate / giờ, giờ dạy, số buổi, Start date, End date,
  chi phí khác) tạm không nhập ở đây mà sửa ở hộp thoại Edit; cách lưu giữ nguyên: Role = Lecturer, Rate / giờ = Rate đầu tiên đã chọn,
  ngày dạy = ngày đầu / cuối quý, giờ dạy / số buổi = 0, không có chi phí khác.
  Course name và Subject type tự điền nên chỉ hiện dạng nhãn nối nhau "Course name - Subject type" ở cuối phần nhập.
  PIC (người phụ trách, không bắt buộc): chọn email trong danh sách PIC của domain (tbl_misc cat = 'PIC', val = domain), lưu vào tbl_course.pic.
  Bên dưới form là danh sách khóa của domain đang chọn: mặc định chỉ khóa chưa kết thúc. Có ô tìm theo chữ (course, subject, PIC) và ô Quarter
  để tìm theo quý; khi đang tìm (có chữ hoặc có chọn quý) danh sách lấy cả khóa đã kết thúc, bỏ tìm thì quay lại chỉ khóa chưa kết thúc.
  Mỗi dòng có nút icon Edit (PermBtn, nút `edit`; rê chuột hiện tên) để sửa hệ số, PIC và giảng viên của khóa. Tên khóa, môn, quý và Rate không sửa được.
  Khi Rate (per hour) của giảng viên ĐẦU TIÊN đổi thì cột rate của khóa đổi theo (server làm, các giảng viên sau không ảnh hưởng).
  Ở hộp thoại Edit, Rate (per hour) của từng giảng viên là danh sách CHỌN trong các Rate hợp lệ của loại môn + quý của khóa (cùng danh sách lúc tạo khóa, lấy qua /api/course/edit-rates), không nhập tay; server kiểm tra lại.
  Nút icon Students (PermBtn, nút `students`; rê chuột hiện tên) mở báo cáo dùng chung "course-students" (ReportViewer): xem danh sách sinh viên của khóa (tbl_grade) và xuất PDF.
  Nút icon Exam list (nút `exam_list`) mở hộp thoại chọn số nhóm (mặc định 2) rồi tải file Excel List for exam theo template (D1, D2... danh sách; S1, S2... bảng ký tên), gọi /api/course/exam-list.
  Nút icon Grades (PermBtn, nút `grades`) mở báo cáo "course-grades" theo mẫu ACADEMIC RECORD: No, Student ID, Full Name, DOB, Total (= A1+A2+A3+A4), Grade, Note; kèm môn, khóa, quý và giảng viên; xem và xuất PDF.
  Nút icon MarkSheet (nút `mark_sheet`) tải ngay file Excel MarkSheet của khóa (không hộp thoại): Student ID, ID Stage 2 / A1-A4 / Grade để trống, Full Name, Class, Email, DOB, Company, Position lấy từ tbl_student.obj_json; gọi /api/course/mark-sheet.
  Nút icon Import grades (nút `import_grades`) chọn file MarkSheet (.xlsx) đã nhập tay A1-A4 / Grade rồi ghi ngược vào tbl_grade của khóa theo Student ID (A1-A4 vào obj_json.objResult, Grade vào obj_json.Grade);
  ô điểm trống thì giữ điểm cũ. Grade: ô Grade có giá trị (kể cả FNS / FCD / CF do admin nhập) thì lấy đúng giá trị đó; ô trống hoặc file không có cột Grade thì app tự tính từ tổng A1-A4 (HD >= 85, D >= 75, C >= 65, P >= 50, F < 50). Tên khóa ở ô B1 của file phải trùng khóa đang chọn, sai khóa thì không import gì và báo lại; Student ID không thuộc khóa thì bỏ qua dòng đó. Gọi /api/course/import-grades.
  Nút icon Print MOET (nút `print_moet`) mở báo cáo "course-moet" (ReportViewer, xem + xuất PDF): giống Grades nhưng chỉ lấy sinh viên có objProfile.MOET = MBA, và điểm =
  điểm môn này * hệ số + điểm môn còn lại của CÙNG module (HRM / FIN / MIS, khai ở form Subject) * hệ số của môn đó. Môn không thuộc module thì báo lỗi.
  Hệ số mặc định lúc chọn môn: LDS, WM, DA = 0.4; LSI, IDM, MIS = 0.6; còn lại 1 (bảng COURSE_COEF_BY_SUBJECT ở courseSchema.js), vẫn sửa tay được.
  Thứ tự icon ở cột Actions: Edit, Students, Grades, Print MOET, Exam list, MarkSheet, Import grades.
  Dữ liệu đi qua /api/course/create (server kiểm tra quyền menu Create Course, domain và môn học).
-->
<template>
  <div class="course-page">
    <div class="form-card native-fields">
      <!-- Tất cả ô nhập trên một dòng: Subject, Quarter, Program, Lecturer, Rate, Coefficient, PIC (hẹp quá thì tự xuống dòng) -->
      <div class="input-row">
        <div class="cell c-subject">
          <v-autocomplete
            v-model="form.subject_key"
            :items="subjectOptions"
            item-title="title"
            item-value="key"
            :loading="loadingSubjects"
            label="Subject"
            no-data-text="No subjects for this domain"
          />
        </div>
        <div class="cell c-quarter">
          <v-select
            v-model="form.quarter"
            :items="quarterOptions"
            label="Quarter"
            :hint="periodHint"
            persistent-hint
          />
        </div>
        <div class="cell c-program">
          <template v-if="programNaming">
            <!-- Môn có program hợp lệ: chỉ đọc. Môn cũ (prg lưu tên domain): chọn program của lớp -->
            <v-text-field
              v-if="!subject || subject.programOk"
              :model-value="subject?.prg || ''"
              label="Program"
              readonly
              :hint="classPreview ? `Class: ${classPreview}` : ''"
              persistent-hint
            />
            <v-select
              v-else
              v-model="form.program"
              :items="programOptions"
              label="Program"
              :hint="classPreview ? `Class: ${classPreview}` : `This subject has no valid program (saved as '${subject.prg}'). Pick the program of this class.`"
              persistent-hint
            />
          </template>
          <!-- Domain chưa có quy tắc tự đặt tên (vd WSU): nhập tay lớp -->
          <v-text-field v-else v-model="form.class_name" label="Class" placeholder="T1" />
        </div>
        <div class="cell c-lecturer">
          <!-- Giảng viên: một ô chọn người dạy; thêm giảng viên khác và các thông tin còn lại (Rate, giờ dạy, chi phí...) nhập ở hộp thoại Edit.
               Dòng giảng viên mang sẵn giá trị mặc định (Role, Rate, ngày dạy) nên cách lưu không đổi -->
          <v-autocomplete
            v-model="form.lecturers[0].lecturer"
            :items="lecturerOptions"
            item-title="name"
            item-value="email"
            return-object
            clearable
            label="Lecturer"
            no-data-text="No lecturers yet. Add them in Lecturer Profile"
          />
        </div>
        <div class="cell c-rate">
          <!-- Các Rate hợp lệ (loại môn + quý): chọn một hoặc nhiều; Rate chọn đầu tiên là Rate mặc định của giảng viên -->
          <v-select
            v-model="form.rate_ids"
            :items="rateItems"
            item-title="title"
            item-value="id"
            multiple
            chips
            closable-chips
            :loading="rateInfo?.loading === true"
            :disabled="!rateItems.length"
            label="Rate"
            :hint="rateNote.text"
            persistent-hint
            :error="rateNote.warn"
          />
        </div>
        <div class="cell c-coef">
          <v-text-field v-model.number="form.coef" type="number" step="0.1" min="0" label="Coefficient" />
        </div>
        <div class="cell c-pic">
          <v-select
            v-model="form.pic"
            :items="picOptions"
            :loading="loadingPics"
            label="PIC"
            clearable
            no-data-text="No PIC configured for this domain"
          />
        </div>
      </div>

      <div class="divider" />

      <!-- Course name - Subject type: tự điền theo môn, quý, program nên chỉ hiện dạng nhãn nối nhau -->
      <div class="course-label">
        <span class="label">Course</span>
        <span class="value">{{ courseLabel }}</span>
        <span v-if="programNaming" class="hint">The class number is assigned when the course is created.</span>
      </div>

      <div class="divider" />

      <div class="actions">
        <v-btn :loading="saving" @click="create">Create Course</v-btn>
        <v-btn variant="text" @click="clearForm">Reset</v-btn>
      </div>
    </div>

    <!-- ── Danh sách khóa ─────────────────────────────────────────────── -->
    <div class="form-card native-fields">
      <div class="section-head">
        <span class="label">Courses</span>
        <div class="list-tools">
          <v-text-field v-model="search" label="Search course, subject or PIC" density="compact" hide-details clearable class="search" />
          <v-select
            v-model="searchQuarter"
            :items="searchQuarterOptions"
            label="Quarter"
            density="compact"
            hide-details
            clearable
            class="search-quarter"
          />
          <!-- Xuất Excel Progress của quý đang chọn ở ô Quarter -->
          <PermBtn
            :menu-key="COURSE_MENU_KEY"
            :btn-key="COURSE_BUTTONS.PROGRESS"
            label="Progress"
            variant="tonal"
            :disabled="!searchQuarter"
            :loading="progressLoading"
            @click="downloadProgress"
          >Progress</PermBtn>
        </div>
      </div>

      <v-progress-linear v-if="loadingCourses" indeterminate />
      <p v-else-if="!visibleCourses.length" class="hint">
        {{ hasFilter ? 'No courses match your search.' : 'No active courses. Use the search to find past courses.' }}
      </p>

      <div v-if="picked.length" class="bulk">
        <span class="hint">{{ picked.length }} course(s) selected</span>
        <PermBtn :menu-key="COURSE_MENU_KEY" :btn-key="COURSE_BUTTONS.LOCK_GRADES" label="Lock grades" size="small" variant="tonal" :loading="locking" @click="lockPicked(true)">Lock grades</PermBtn>
        <PermBtn :menu-key="COURSE_MENU_KEY" :btn-key="COURSE_BUTTONS.LOCK_GRADES" label="Unlock grades" size="small" variant="tonal" :loading="locking" @click="lockPicked(false)">Unlock grades</PermBtn>
      </div>

      <div v-if="visibleCourses.length" class="table-wrap">
        <table class="courses">
          <thead>
            <tr>
              <th><input type="checkbox" aria-label="Select all courses" :checked="allPicked" @change="toggleAll"></th>
              <th>Course</th><th>PIC</th>
              <th>Coef</th><th>Lecturer</th><th class="num">NoOfStudent</th><th class="num">NoOfMark</th><th class="num">NoOfCheck</th><th class="col-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in visibleCourses" :key="c.id">
              <td><input v-model="picked" type="checkbox" :value="c.id" :aria-label="`Select ${c.courseName}`"></td>
              <td class="nowrap">{{ c.courseName }} <span v-if="c.gradeLocked" title="Grades locked"><AppIcon name="mdiLock" :size="14" /></span></td>
              <td>{{ c.pic || '—' }}</td>
              <td>{{ c.coef ?? '—' }}</td>
              <td>{{ c.lecturers[0]?.name || '—' }}</td>
              <td class="num">{{ c.students }}</td>
              <td class="num">{{ c.marked }}</td>
              <td class="num">{{ c.checked }}</td>
              <td class="col-actions">
                <!-- Nút dạng icon (thứ tự: Edit, Students, Grades); rê chuột vào hiện tên nút. Bọc span để tooltip bám được vào PermBtn (nút bị ẩn do thiếu quyền thì span rỗng, không chiếm chỗ) -->
                <v-tooltip text="Edit" location="top">
                  <template #activator="{ props: tip }">
                    <span v-bind="tip" class="d-inline-block mr-1">
                      <PermBtn
                        :menu-key="COURSE_MENU_KEY"
                        :btn-key="COURSE_BUTTONS.EDIT"
                        label="Edit"
                        icon
                        size="small"
                        variant="tonal"
                        aria-label="Edit"
                        @click="openEdit(c)"
                      ><AppIcon name="mdiPencil" :size="18" /></PermBtn>
                    </span>
                  </template>
                </v-tooltip>
                <!-- <v-tooltip text="Students" location="top">
                  <template #activator="{ props: tip }">
                    <span v-bind="tip" class="d-inline-block mr-1">
                      <PermBtn
                        :menu-key="COURSE_MENU_KEY"
                        :btn-key="COURSE_BUTTONS.STUDENTS"
                        label="Students"
                        icon
                        size="small"
                        variant="tonal"
                        aria-label="Students"
                        @click="openStudents(c)"
                      ><AppIcon name="mdiAccountGroup" :size="18" /></PermBtn>
                    </span>
                  </template>
                </v-tooltip> -->
                <v-tooltip text="Grades" location="top">
                  <template #activator="{ props: tip }">
                    <span v-bind="tip" class="d-inline-block mr-1">
                      <PermBtn
                        :menu-key="COURSE_MENU_KEY"
                        :btn-key="COURSE_BUTTONS.GRADES"
                        label="Grades"
                        icon
                        size="small"
                        variant="tonal"
                        aria-label="Grades"
                        @click="openGrades(c)"
                      ><AppIcon name="mdiClipboardListOutline" :size="18" /></PermBtn>
                    </span>
                  </template>
                </v-tooltip>
                <v-tooltip text="Print MOET" location="top">
                  <template #activator="{ props: tip }">
                    <span v-bind="tip" class="d-inline-block mr-1">
                      <PermBtn
                        :menu-key="COURSE_MENU_KEY"
                        :btn-key="COURSE_BUTTONS.PRINT_MOET"
                        label="Print MOET"
                        icon
                        size="small"
                        variant="tonal"
                        aria-label="Print MOET"
                        @click="openMoet(c)"
                      ><AppIcon name="mdiPrinter" :size="18" /></PermBtn>
                    </span>
                  </template>
                </v-tooltip>
                <v-tooltip text="Exam list (Excel)" location="top">
                  <template #activator="{ props: tip }">
                    <span v-bind="tip" class="d-inline-block mr-1">
                      <PermBtn
                        :menu-key="COURSE_MENU_KEY"
                        :btn-key="COURSE_BUTTONS.EXAM_LIST"
                        label="Exam list"
                        icon
                        size="small"
                        variant="tonal"
                        aria-label="Exam list"
                        @click="openExamList(c)"
                      ><AppIcon name="mdiFileExcelOutline" :size="18" /></PermBtn>
                    </span>
                  </template>
                </v-tooltip>
                <v-tooltip text="MarkSheet (Excel)" location="top">
                  <template #activator="{ props: tip }">
                    <span v-bind="tip" class="d-inline-block mr-1">
                      <PermBtn
                        :menu-key="COURSE_MENU_KEY"
                        :btn-key="COURSE_BUTTONS.MARK_SHEET"
                        label="MarkSheet"
                        icon
                        size="small"
                        variant="tonal"
                        aria-label="MarkSheet"
                        :loading="markSheetLoadingId === c.id"
                        :disabled="!!markSheetLoadingId"
                        @click="downloadMarkSheetFile(c)"
                      ><AppIcon name="mdiFileTableOutline" :size="18" /></PermBtn>
                    </span>
                  </template>
                </v-tooltip>
                <v-tooltip text="Import grades (Excel)" location="top">
                  <template #activator="{ props: tip }">
                    <span v-bind="tip" class="d-inline-block">
                      <PermBtn
                        :menu-key="COURSE_MENU_KEY"
                        :btn-key="COURSE_BUTTONS.IMPORT_GRADES"
                        label="Import grades"
                        icon
                        size="small"
                        variant="tonal"
                        aria-label="Import grades"
                        :loading="gradeImportLoadingId === c.id"
                        :disabled="!!gradeImportLoadingId"
                        @click="pickGradeFile(c)"
                      ><AppIcon name="mdiFileUploadOutline" :size="18" /></PermBtn>
                    </span>
                  </template>
                </v-tooltip>
                <v-tooltip text="Add cost" location="top">
                  <template #activator="{ props: tip }">
                    <span v-bind="tip" class="d-inline-block ml-1">
                      <PermBtn :menu-key="COURSE_MENU_KEY" :btn-key="COURSE_BUTTONS.ADD_COST" label="Add cost" icon size="small" variant="tonal" aria-label="Add cost" @click="openCost(c)"><AppIcon name="mdiCashPlus" :size="18" /></PermBtn>
                    </span>
                  </template>
                </v-tooltip>
                <v-tooltip text="Lock grades" location="top">
                  <template #activator="{ props: tip }">
                    <span v-bind="tip" class="d-inline-block ml-1">
                      <PermBtn :menu-key="COURSE_MENU_KEY" :btn-key="COURSE_BUTTONS.LOCK_GRADES" label="Lock grades" icon size="small" variant="tonal" aria-label="Lock grades" @click="openLock(c)"><AppIcon name="mdiLockOutline" :size="18" /></PermBtn>
                    </span>
                  </template>
                </v-tooltip>
                <v-tooltip text="Delete course" location="top">
                  <template #activator="{ props: tip }">
                    <span v-bind="tip" class="d-inline-block ml-1">
                      <PermBtn :menu-key="COURSE_MENU_KEY" :btn-key="COURSE_BUTTONS.DELETE" label="Delete course" icon size="small" variant="tonal" color="error" aria-label="Delete course" @click="removeCourse(c)"><AppIcon name="mdiDeleteOutline" :size="18" /></PermBtn>
                    </span>
                  </template>
                </v-tooltip>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- ── Sửa khóa ───────────────────────────────────────────────────── -->
    <v-dialog v-model="editDialog" max-width="1000" persistent>
      <v-card class="native-fields">
        <v-card-title>Edit course — {{ editTarget?.courseName }}</v-card-title>
        <v-card-text>
          <p class="hint edit-info">
            {{ editTarget?.subject }} · {{ editTarget?.startDate }} → {{ editTarget?.endDate }} ·
            Rate {{ courseRatesText(editTarget) || 'not set' }}.
            The course name, subject, quarter and rate cannot be changed.
          </p>
          <v-row>
            <v-col cols="12" md="2">
              <v-text-field v-model.number="editForm.coef" type="number" step="0.1" min="0" label="Coefficient" />
            </v-col>
            <v-col cols="12" md="5">
              <v-select
                v-model="editForm.pic"
                :items="editPicOptions"
                label="PIC"
                clearable
                no-data-text="No PIC configured for this domain"
              />
            </v-col>
            <v-col cols="12" md="5">
              <v-autocomplete
                v-model="editForm.lecturers[0].lecturer"
                :items="lecturerOptions"
                item-title="name"
                item-value="email"
                return-object
                label="Lecturer"
                hint="Teaching hours, hourly rate and other costs are entered in Add cost."
                persistent-hint
                no-data-text="No lecturers yet. Add them in Lecturer Profile"
              />
            </v-col>
          </v-row>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="savingEdit" @click="editDialog = false">Cancel</v-btn>
          <v-btn :loading="savingEdit" @click="saveEdit">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ── Danh sách sinh viên của khóa (báo cáo dùng chung, xem + xuất PDF) ── -->
    <ReportViewer
      v-model="studentsOpen"
      report-key="course-students"
      :params="{ course_id: studentsCourse?.id }"
      :title="`Students — ${studentsCourse?.courseName || ''}`"
    />

    <!-- ── Exam list của khóa: chọn số nhóm rồi tải file Excel theo template ── -->
    <v-dialog v-model="examOpen" max-width="420" persistent>
      <v-card class="native-fields">
        <v-card-title>Exam list — {{ examCourse?.courseName }}</v-card-title>
        <v-card-text>
          <v-text-field
            v-model.number="examGroups"
            type="number"
            :min="1"
            :max="EXAM_LIST_MAX_GROUPS"
            label="Number of groups"
            :hint="`Students are split evenly in list order. Each group gets a list sheet (D1, D2...) and a signature sheet (S1, S2...).`"
            persistent-hint
          />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" :disabled="examLoading" @click="examOpen = false">Cancel</v-btn>
          <v-btn :loading="examLoading" @click="downloadExam">Download Excel</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ── Bảng điểm của khóa (báo cáo dùng chung, xem + xuất PDF) ── -->
    <ReportViewer
      v-model="gradesOpen"
      report-key="course-grades"
      :params="{ course_id: gradesCourse?.id }"
      :title="`Grades — ${gradesCourse?.courseName || ''}`"
    />

    <!-- ── Bảng điểm MOET của khóa (môn thuộc module HRM / FIN / MIS, chỉ sinh viên MOET = MBA) ── -->
    <ReportViewer
      v-model="moetOpen"
      report-key="course-moet"
      :params="{ course_id: moetCourse?.id }"
      :title="`MOET — ${moetCourse?.courseName || ''}`"
    />

    <!-- ── Import grades: input file ẩn (nút Import grades mở nó) + kết quả import ── -->
    <input ref="gradeFileInput" type="file" accept=".xlsx" class="d-none" @change="onGradeFile" />
    <v-dialog v-model="gradeResultOpen" max-width="640">
      <v-card v-if="gradeResult" class="native-fields">
        <v-card-title>Import grades — {{ gradeResult.courseName }}</v-card-title>
        <v-card-text>
          <p>
            {{ gradeResult.updated }} student(s) updated, {{ gradeResult.skipped.length }} row(s) skipped<template v-if="gradeResult.blank">, {{ gradeResult.blank }} row(s) without grades</template>.
          </p>
          <p v-if="gradeResult.autoGraded?.length" class="hint">
            {{ gradeResult.autoGraded.length }} grade(s) were calculated automatically from A1-A4
            <template v-if="!gradeResult.hasGradeColumn">(the file has no Grade column)</template>.
          </p>
          <p v-if="gradeResult.locked?.length">
            <b>Not imported because grades are locked:</b> {{ gradeResult.locked.join(', ') }}
          </p>
          <ul v-if="gradeResult.skipped.length" class="import-skipped">
            <li v-for="s in gradeResult.skipped" :key="`${s.row}-${s.mssv}`">
              Row {{ s.row }}<template v-if="s.mssv"> ({{ s.mssv }})</template>: {{ s.reason }}
            </li>
          </ul>
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn @click="gradeResultOpen = false">Close</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
    <CourseCostDialog v-model="costOpen" :course="costCourse" :domain="domain" :lecturer-options="lecturerOptions" @saved="loadCourses" />
    <CourseLockDialog v-model="lockOpen" :course="lockCourse" :domain="domain" @saved="loadCourses" />
  </div>
</template>

<script setup>
import CourseCostDialog from '~/components/Course/CourseCostDialog.vue'
import { deleteCourseViaApi, setCourseLocks, downloadCourseProgress } from '~/data/repositories/courseRepository'
import { courseErrorMessage } from '~/data/transformers/courseTransformer'
import CourseLockDialog from '~/components/Course/CourseLockDialog.vue'
import { COURSE_MENU_KEY, COURSE_BUTTONS, emptyCourseForm } from '~/data/schemas/courseSchema'
import { EXAM_LIST_MAX_GROUPS, examListFileName } from '~/data/transformers/examListModel'
import { markSheetFileName } from '~/data/transformers/markSheetModel'
import { courseToEditForm, courseRatesText } from '~/data/transformers/courseTransformer'
import { buildQuarterOptions, formatAmount } from '~/data/transformers/subjectTransformer'
import {
  courseNamePlan, previewCourseName, quarterRange, courseInQuarter, rateHint, isProgramNaming, knownPrograms, resolveProgram,
  defaultCoefForSubject
} from '~/data/transformers/courseRules'

definePageMeta({ title: 'Create Course — Academic Admin' })

const { fetchSubjects, fetchCourseNames, fetchRates, fetchPics, createCourse, fetchCourses, updateCourse, importGrades } = useCourseData()
const { fetchLecturers } = useLecturerData()
const snackbar = useSnackbarStore()
const { user } = storeToRefs(useUserStore())

const form = reactive(emptyCourseForm())
const subjectOptions = ref([])
const lecturerOptions = ref([])
const picOptions = ref([])
const loadingPics = ref(false)
const loadingSubjects = ref(false)
const saving = ref(false)

// Quý để chọn: từ quý hiện tại (giờ Việt Nam), đủ 2 năm, giống form Rate
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' })
const quarterOptions = buildQuarterOptions(today)

const domain = computed(() => user.value.domain)
const subject = computed(() => subjectOptions.value.find(s => s.key === form.subject_key) || null)
const programNaming = computed(() => isProgramNaming(domain.value)) // true: tên lớp theo program; false: nhập tay Class
const programOptions = computed(() => knownPrograms(domain.value))
// Đổi môn thì bỏ program đã chọn tay của môn trước và điền sẵn hệ số theo mã môn (LDS, WM, DA = 0.4; LSI, IDM, MIS = 0.6; còn lại 1).
// Hệ số vẫn sửa được sau đó; chỉ điền lại khi đổi môn.
watch(() => form.subject_key, () => {
  form.program = ''
  form.coef = defaultCoefForSubject(subject.value?.value)
})

// Dữ liệu dựng tên: mã môn lấy từ môn đã chọn; program = prg của môn nếu hợp lệ, không thì program đã chọn
const nameInput = computed(() => ({
  domain: domain.value,
  subjCode: subject.value?.value || '',
  program: resolveProgram(domain.value, subject.value?.prg, form.program),
  quarter: form.quarter,
  className: form.class_name
}))

// Số thứ tự dự kiến: lấy tên các khóa đang dùng cùng tiền tố (DB mới là nơi chốt số khi tạo)
const existingNames = ref([])
let namesRequest = 0
const prefix = computed(() => {
  const plan = courseNamePlan(nameInput.value)
  return plan?.numbered ? plan.name : ''
})
watch(prefix, async (p) => {
  const id = ++namesRequest
  existingNames.value = []
  if (!p) return
  const names = await fetchCourseNames(p)
  if (id === namesRequest) existingNames.value = names
}, { immediate: true })

const courseName = computed(() => previewCourseName(nameInput.value, existingNames.value))
// Nhãn "Course name - Subject type"; thiếu phần nào thì chỉ hiện phần có
const courseLabel = computed(() => [courseName.value, subject.value?.type].filter(Boolean).join(' - ') || '—')
// Phần lớp dự kiến (chỉ khi tên theo program) = phần sau dấu '_' cuối cùng của tên, vd BAP_Q426_T2 -> T2
const classPreview = computed(() =>
  programNaming.value && courseName.value ? courseName.value.slice(courseName.value.lastIndexOf('_') + 1) : ''
)

// Khóa kéo dài cả quý: hiện khoảng ngày được suy ra để người dùng biết
const periodHint = computed(() => {
  if (!form.quarter) return 'Course runs for the whole quarter'
  const { start, end } = quarterRange(form.quarter)
  return `${start} → ${end}`
})

// Các Rate hợp lệ: tra theo loại môn của môn học và quý đã chọn (server quyết định; giai đoạn được phép trùng nên có thể nhiều Rate)
const rateInfo = ref(null)
let rateRequest = 0
watch([subject, () => form.quarter, domain], async ([subj, quarter, d]) => {
  const id = ++rateRequest
  form.rate_ids = []
  if (!subj || !quarter || !d) { rateInfo.value = null; return }
  rateInfo.value = { loading: true }
  const info = await fetchRates(d, subj, quarter)
  if (id !== rateRequest) return
  rateInfo.value = info
  // Chỉ có đúng một Rate thì chọn sẵn (giống cách cũ); nhiều Rate thì để người dùng chọn
  if (info.rates?.length === 1) form.rate_ids = [info.rates[0].id]
}, { immediate: true })

const rateItems = computed(() =>
  (rateInfo.value?.rates || []).map(r => ({
    id: r.id,
    title: `${formatAmount(r.rate)} (${r.validFrom} → ${r.validThru || 'no end'})`
  }))
)
// Các Rate đã chọn theo thứ tự chọn: Rate đầu tiên là Rate mặc định của giảng viên
const selectedRates = computed(() =>
  form.rate_ids.map(id => (rateInfo.value?.rates || []).find(r => r.id === id)).filter(Boolean)
)
const rateNote = computed(() => rateHint(rateInfo.value, form.quarter))

// Mặc định cho phần giảng viên: Rate đã chọn, ngày đầu / cuối của quý
const defaultRate = computed(() => selectedRates.value[0]?.rate ?? 0)
const courseDates = computed(() => (form.quarter ? quarterRange(form.quarter) : { start: '', end: '' }))
const lecturerDefaults = computed(() => ({
  cost_up: defaultRate.value,
  start_date: courseDates.value.start,
  end_date: courseDates.value.end
}))
// Đổi Rate / quý thì cập nhật các dòng giảng viên CHƯA bị sửa tay (còn trống / bằng 0 hoặc đang bằng mặc định cũ)
watch(defaultRate, (now, before) => {
  for (const l of form.lecturers) {
    if (!Number(l.cost_up) || Number(l.cost_up) === Number(before)) l.cost_up = now
  }
})
watch(courseDates, (now, before) => {
  for (const l of form.lecturers) {
    if (!l.start_date || l.start_date === before.start) l.start_date = now.start
    if (!l.end_date || l.end_date === before.end) l.end_date = now.end
  }
})

const clearForm = () => Object.assign(form, emptyCourseForm())

// Môn học chỉ lấy theo domain đang chọn; đổi domain thì tải lại và bỏ môn đang chọn
watch(() => user.value.domain, async (d) => {
  form.subject_key = ''
  loadingSubjects.value = true
  try {
    subjectOptions.value = await fetchSubjects(d)
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to load subjects.', color: 'error' })
  } finally {
    loadingSubjects.value = false
  }
}, { immediate: true })

// PIC theo domain đang chọn: đổi domain thì tải lại danh sách và bỏ PIC đang chọn
let picRequest = 0
watch(() => user.value.domain, async (d) => {
  const id = ++picRequest
  form.pic = ''
  picOptions.value = []
  if (!d) return
  loadingPics.value = true
  try {
    const emails = await fetchPics(d)
    if (id === picRequest) picOptions.value = emails
  } catch (e) {
    if (id === picRequest) snackbar.trigger({ message: e.message || 'Failed to load PIC list.', color: 'error' })
  } finally {
    if (id === picRequest) loadingPics.value = false
  }
}, { immediate: true })

// Giảng viên theo domain đang chọn: đổi domain thì tải lại và bỏ giảng viên đang chọn trên form tạo khóa
let lecturerRequest = 0
watch(() => user.value.domain, async (d, before) => {
  const id = ++lecturerRequest
  if (before) for (const l of form.lecturers) l.lecturer = null
  lecturerOptions.value = []
  try {
    const list = await fetchLecturers(d)
    if (id === lecturerRequest) lecturerOptions.value = list
  } catch (e) {
    if (id === lecturerRequest) snackbar.trigger({ message: e.message || 'Failed to load lecturers.', color: 'error' })
  }
}, { immediate: true })

// ── Danh sách sinh viên của khóa (nút Students) ─────────────────────────────
const studentsOpen = ref(false)
const studentsCourse = ref(null)
const openStudents = (c) => {
  studentsCourse.value = c
  studentsOpen.value = true
}

// ── Exam list của khóa (nút Exam list): file Excel theo template, chia sinh viên thành các nhóm ─────────
const { downloadExamList, downloadMarkSheet } = useReport()
const examOpen = ref(false)
const examCourse = ref(null)
const examGroups = ref(2)
const examLoading = ref(false)
const openExamList = (c) => {
  examCourse.value = c
  examOpen.value = true
}
const downloadExam = async () => {
  const groups = Number(examGroups.value)
  if (!Number.isInteger(groups) || groups < 1 || groups > EXAM_LIST_MAX_GROUPS) {
    snackbar.trigger({ message: `Number of groups must be a whole number from 1 to ${EXAM_LIST_MAX_GROUPS}.`, color: 'error' })
    return
  }
  examLoading.value = true
  try {
    await downloadExamList(examCourse.value.id, groups, examListFileName(examCourse.value.courseName))
    examOpen.value = false
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to create the exam list.', color: 'error' })
  } finally {
    examLoading.value = false
  }
}

// ── MarkSheet của khóa (nút MarkSheet): tải thẳng file Excel, mỗi lần một khóa ─────────
const markSheetLoadingId = ref(0)
const downloadMarkSheetFile = async (c) => {
  if (markSheetLoadingId.value) return
  markSheetLoadingId.value = c.id
  try {
    await downloadMarkSheet(c.id, markSheetFileName(c.courseName))
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to create the MarkSheet.', color: 'error' })
  } finally {
    markSheetLoadingId.value = 0
  }
}

// ── Import grades (nút Import grades): chọn file MarkSheet đã nhập điểm tay, mỗi lần một khóa ─────────
const gradeFileInput = ref(null)
const gradeImportCourse = ref(null)
const gradeImportLoadingId = ref(0)
const gradeResult = ref(null)
const gradeResultOpen = ref(false)
const pickGradeFile = (c) => {
  if (gradeImportLoadingId.value) return
  gradeImportCourse.value = c
  gradeFileInput.value?.click()
}
const onGradeFile = async (event) => {
  const file = event.target.files?.[0]
  event.target.value = '' // cho phép chọn lại cùng một file
  const c = gradeImportCourse.value
  if (!file || !c) return
  gradeImportLoadingId.value = c.id
  try {
    const res = await importGrades(c.id, file)
    gradeResult.value = res
    gradeResultOpen.value = true
    loadCourses() // cập nhật NoOfMark
    snackbar.trigger({
      message: `Imported grades for ${res.updated} student(s), ${res.skipped.length} row(s) skipped.`,
      color: res.updated > 0 && !res.skipped.length ? 'success' : 'warning'
    })
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to import grades.', color: 'error' })
  } finally {
    gradeImportLoadingId.value = 0
  }
}

// ── Bảng điểm của khóa (nút Grades) ─────────────────────────────────────────
const gradesOpen = ref(false)
const gradesCourse = ref(null)
const openGrades = (c) => {
  gradesCourse.value = c
  gradesOpen.value = true
}

// ── Bảng điểm MOET của khóa (nút Print MOET) ────────────────────────────────
// Giống Grades nhưng điểm = điểm môn này * hệ số + điểm môn còn lại của cùng module * hệ số của môn đó; chỉ sinh viên MOET = MBA.
// Môn không thuộc module thì server báo lỗi (ReportViewer hiện thông báo).
const moetOpen = ref(false)
const moetCourse = ref(null)
const openMoet = (c) => {
  moetCourse.value = c
  moetOpen.value = true
}

// ── Danh sách khóa ──────────────────────────────────────────────────────────
const STATUS_LABEL = { running: 'In progress', upcoming: 'Upcoming', ended: 'Ended' }
const courses = ref([])
const loadingCourses = ref(false)
const search = ref('')
const searchQuarter = ref('') // lọc theo quý 'YYYYQn'; '' = mọi quý

// Quý để lọc: 12 quý trước đến 7 quý sau quý hiện tại (xem được cả khóa cũ), xếp từ mới đến cũ
const searchQuarterOptions = buildQuarterOptions(`${Number(today.slice(0, 4)) - 3}${today.slice(4)}`, 20).reverse()
// Đang tìm (có chữ hoặc có chọn quý): lấy cả khóa đã kết thúc; không tìm thì chỉ khóa chưa kết thúc
const hasFilter = computed(() => !!(search.value || '').trim() || !!searchQuarter.value)

// ── Progress: file Excel theo quý đang chọn ────────────────────────────────
const progressLoading = ref(false)
async function downloadProgress() {
  const quarter = searchQuarter.value
  if (!quarter) return
  progressLoading.value = true
  try {
    const url = URL.createObjectURL(await downloadCourseProgress(domain.value, quarter))
    const a = document.createElement('a')
    a.href = url
    a.download = `Progress_${domain.value}_${quarter}.xlsx`
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  } catch (e) {
    // Lỗi của request tải file trả về dạng Blob nên đọc lại để lấy thông báo
    const body = e?.data instanceof Blob ? await e.data.text().then(JSON.parse).catch(() => null) : e?.data
    const message = String(body?.statusMessage || '').replace(/^INVALID:\s*/, '')
    snackbar.trigger({ message: message || 'Failed to create the progress report.', color: 'error' })
  } finally {
    progressLoading.value = false
  }
}

let courseListRequest = 0
async function loadCourses() {
  const id = ++courseListRequest
  if (!domain.value) { courses.value = []; return }
  loadingCourses.value = true
  try {
    const rows = await fetchCourses(domain.value, hasFilter.value)
    if (id === courseListRequest) courses.value = rows
  } catch (e) {
    if (id === courseListRequest) snackbar.trigger({ message: e.message || 'Failed to load courses.', color: 'error' })
  } finally {
    if (id === courseListRequest) loadingCourses.value = false
  }
}
// Đổi domain, hoặc chuyển giữa "không tìm" và "đang tìm" thì tải lại (gõ thêm chữ khi đang tìm không gọi lại server)
watch([domain, hasFilter], loadCourses, { immediate: true })

const visibleCourses = computed(() => {
  const q = (search.value || '').trim().toLowerCase()
  return courses.value.filter(c =>
    (!q || `${c.courseName} ${c.subject} ${c.pic}`.toLowerCase().includes(q)) &&
    (!searchQuarter.value || courseInQuarter(c, searchQuarter.value))
  )
})

// ── Sửa khóa ────────────────────────────────────────────────────────────────
const editDialog = ref(false)
const editTarget = ref(null)
const editForm = reactive({ coef: 1, pic: '', lecturers: [] })
const savingEdit = ref(false)
// PIC hiện tại của khóa có thể không còn trong danh sách của domain: vẫn hiện để không bị mất khi xem
const editPicOptions = computed(() => {
  const cur = editTarget.value?.pic
  return cur && !picOptions.value.includes(cur) ? [cur, ...picOptions.value] : picOptions.value
})

async function openEdit(c) {
  editTarget.value = c
  Object.assign(editForm, courseToEditForm(c))
  editDialog.value = true
}

async function saveEdit() {
  savingEdit.value = true
  try {
    const saved = await updateCourse(editTarget.value.id, editForm, domain.value)
    snackbar.trigger({ message: `Course ${saved.courseName} updated.`, color: 'success' })
    editDialog.value = false
    await loadCourses()
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to update course.', color: 'error' })
  } finally {
    savingEdit.value = false
  }
}

// ── Add Cost ────────────────────────────────────────────────────────────────
const costOpen = ref(false)
const costCourse = ref(null)
const openCost = (c) => {
  costCourse.value = c
  costOpen.value = true
}

// ── Xóa khóa chưa có học viên ───────────────────────────────────────────────
async function removeCourse(c) {
  if (!confirm(`Delete course ${c.courseName}? Only a course without students can be deleted.`)) return
  try {
    await deleteCourseViaApi(c.id, domain.value)
    snackbar.trigger({ message: `Course ${c.courseName} deleted.`, color: 'success' })
    await loadCourses()
  } catch (e) {
    snackbar.trigger({ message: courseErrorMessage(e), color: 'error' })
  }
}

// ── Khóa điểm: từng khóa (hộp thoại) hoặc nhiều / toàn bộ khóa đã chọn ────────
const lockOpen = ref(false)
const lockCourse = ref(null)
const openLock = (c) => {
  lockCourse.value = c
  lockOpen.value = true
}
const picked = ref([])
const locking = ref(false)
const allPicked = computed(() => !!visibleCourses.value.length && visibleCourses.value.every(c => picked.value.includes(c.id)))
const toggleAll = (ev) => { picked.value = ev.target.checked ? visibleCourses.value.map(c => c.id) : [] }
async function lockPicked(locked) {
  // chỉ các khóa đang hiện trên lưới
  const ids = visibleCourses.value.map(c => c.id).filter(id => picked.value.includes(id))
  if (!ids.length || !confirm(`${locked ? 'Lock' : 'Unlock'} grades of ${ids.length} course(s)?`)) return
  locking.value = true
  try {
    await setCourseLocks({ domain: domain.value, courseIds: ids, locked })
    picked.value = []
    await loadCourses()
  } catch (e) {
    snackbar.trigger({ message: courseErrorMessage(e), color: 'error' })
  } finally {
    locking.value = false
  }
}
watch(domain, () => { picked.value = [] })

async function create() {
  saving.value = true
  try {
    const course = await createCourse({ ...form }, subject.value, domain.value)
    // Khóa luôn được tạo; cảnh báo nếu chưa có Rate hoặc không lưu được phần chi tiết (PIC, Rate, ngày dạy, chi phí khác)
    const warnings = []
    if (course.detailsSaved === false) warnings.push('but the rates, lecturer details and PIC could not be saved, please contact the administrator')
    else if (!course.rates?.length) warnings.push('without a rate (none selected or none found for this subject type and quarter)')
    snackbar.trigger(
      warnings.length
        ? { message: `Course ${course.courseName} created ${warnings.join(' and ')}.`, color: 'warning' }
        : { message: `Course ${course.courseName} created.`, color: 'success' }
    )
    clearForm()
    existingNames.value = []
    loadCourses()
  } catch (e) {
    snackbar.trigger({ message: e.message || 'Failed to create course.', color: 'error' })
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.import-skipped { margin: 0.75rem 0 0 1.25rem; font-size: 0.875rem; max-height: 280px; overflow-y: auto; }
.course-page { max-width: none; width: 100%; display: flex; flex-direction: column; gap: 1rem; }

.form-card {
  background: #fff;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.label {
  font-size: 0.9rem;
  font-weight: 600;
  color: #64748b;
}

.hint { font-size: 0.8rem; color: #64748b; }
/* Nhãn Course name - Subject type */
.input-row { display: flex; flex-wrap: wrap; align-items: flex-start; gap: 0 0.75rem; }
.input-row .cell { min-width: 0; }
.input-row .c-subject { flex: 2 1 220px; }
.input-row .c-quarter { flex: 1 1 150px; }
.input-row .c-program { flex: 1 1 140px; }
.input-row .c-lecturer { flex: 2 1 200px; }
.input-row .c-rate { flex: 2 1 230px; }
.input-row .c-coef { flex: 0 1 110px; }
.input-row .c-pic { flex: 1.5 1 180px; }
.course-label { display: flex; align-items: baseline; flex-wrap: wrap; gap: 0.5rem 0.75rem; }
.course-label .value { font-size: 1rem; font-weight: 600; color: #0f172a; }
.edit-info { margin-bottom: 1rem; }

.section-head { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
.list-tools { display: flex; align-items: center; gap: 1rem; }
.list-tools .search { min-width: 260px; }
.list-tools .search-quarter { min-width: 150px; }

.table-wrap { overflow-x: auto; }
table.courses { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
table.courses th {
  text-align: left; font-size: 0.8rem; font-weight: 600; color: #64748b;
  padding: 0.5rem 0.75rem; border-bottom: 1px solid #e2e8f0; white-space: nowrap;
}
table.courses td { padding: 0.5rem 0.75rem; border-bottom: 1px solid #f1f5f9; vertical-align: top; }
.nowrap { white-space: nowrap; }
table.courses th.num, table.courses td.num { text-align: right; }
.col-actions { white-space: nowrap; text-align: right; }
.bulk { display: flex; align-items: center; gap: 0.5rem; }

.status { font-size: 0.75rem; padding: 2px 8px; border-radius: 999px; white-space: nowrap; }
.status.running { background: #dcfce7; color: #166534; }
.status.upcoming { background: #dbeafe; color: #1e40af; }
.status.ended { background: #f1f5f9; color: #64748b; }

.divider {
  border: none;
  border-top: 1px solid #f1f5f9;
  margin: 0;
}

.actions { display: flex; gap: 0.5rem; padding-top: 0.25rem; }
</style>
