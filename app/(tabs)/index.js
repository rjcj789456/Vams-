// MayorDashboard.js
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { supabase } from "../utils/supabase";
import {
  carColors,
  formatDateForPicker,
  formatTimeForPicker,
  getDaysInMonth,
  statusOptions,
} from "../utils/utlis";

const { width } = Dimensions.get("window");

export default function MayorDashboard() {
  const [currentDate, setCurrentDate] = useState(new Date(2026, 0, 1));
  const [viewMode, setViewMode] = useState("both");
  const [selectedDate, setSelectedDate] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showAddMeetingModal, setShowAddMeetingModal] = useState(false);
  const [showBookCarModal, setShowBookCarModal] = useState(false);
  const [showAddCarModal, setShowAddCarModal] = useState(false);
  const [showEditStatusModal, setShowEditStatusModal] = useState(false);
  const [editingBooking, setEditingBooking] = useState(null);

  // Data states
  const [mayorSchedule, setMayorSchedule] = useState([]);
  const [carSchedule, setCarSchedule] = useState([]);
  const [cars, setCars] = useState([]);
  const [loading, setLoading] = useState(true);

  // Date/Time picker states
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showStartTimePicker, setShowStartTimePicker] = useState(false);
  const [showEndTimePicker, setShowEndTimePicker] = useState(false);
  const [pickerMode, setPickerMode] = useState("meeting"); // 'meeting' or 'car'
  const [tempDate, setTempDate] = useState(new Date());
  const [tempStartTime, setTempStartTime] = useState(new Date());
  const [tempEndTime, setTempEndTime] = useState(new Date());

  // Form states for Add Meeting
  const [meetingForm, setMeetingForm] = useState({
    title: "",
    date: "",
    time: "",
    location: "",
    attended_by: "",
  });

  // Form states for Book Car
  const [carBookingForm, setCarBookingForm] = useState({
    car_id: "",
    car_name: "",
    date: "",
    borrower: "",
    purpose: "",
    time: "",
    status: "pending",
  });

  // Form states for Add Car
  const [carForm, setCarForm] = useState({
    name: "",
    color: "#3b82f6",
  });

  useEffect(() => {
    fetchAllData();
  }, [currentDate]);

  const fetchAllData = async () => {
    setLoading(true);
    try {
      await Promise.all([
        fetchMayorSchedule(),
        fetchCarSchedule(),
        fetchCars(),
      ]);
    } catch (error) {
      console.error("Error fetching data:", error);
      Alert.alert("Error", "Failed to load data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fetchMayorSchedule = async () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const startDate = new Date(year, month, 1).toISOString().split("T")[0];
    const endDate = new Date(year, month + 1, 0).toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("mayor_schedule")
      .select("*")
      .gte("date", startDate)
      .lte("date", endDate)
      .order("date", { ascending: true });

    if (error) {
      console.error("Error fetching mayor schedule:", error);
      return;
    }

    setMayorSchedule(data || []);
  };

  const fetchCarSchedule = async () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const startDate = new Date(year, month, 1).toISOString().split("T")[0];
    const endDate = new Date(year, month + 1, 0).toISOString().split("T")[0];

    const { data, error } = await supabase
      .from("car_schedule")
      .select("*")
      .gte("date", startDate)
      .lte("date", endDate)
      .order("date", { ascending: true });

    if (error) {
      console.error("Error fetching car schedule:", error);
      return;
    }

    setCarSchedule(data || []);
  };

  const fetchCars = async () => {
    const { data, error } = await supabase
      .from("cars")
      .select("*")
      .order("id", { ascending: true });

    if (error) {
      console.error("Error fetching cars:", error);
      return;
    }

    setCars(data || []);
  };

  const handleAddMeeting = async () => {
    if (!meetingForm.title || !meetingForm.date || !meetingForm.time) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    const { data, error } = await supabase
      .from("mayor_schedule")
      .insert([meetingForm])
      .select();

    if (error) {
      Alert.alert("Error", "Failed to add meeting");
      console.error(error);
      return;
    }

    Alert.alert("Success", "Meeting added successfully!");
    setShowAddMeetingModal(false);
    setMeetingForm({
      title: "",
      date: "",
      time: "",
      location: "",
      attended_by: "",
    });
    fetchMayorSchedule();
  };

  const handleBookCar = async () => {
    if (
      !carBookingForm.car_id ||
      !carBookingForm.date ||
      !carBookingForm.borrower ||
      !carBookingForm.purpose ||
      !carBookingForm.time
    ) {
      Alert.alert("Error", "Please fill in all required fields");
      return;
    }

    const selectedCar = cars.find(
      (c) => c.id === parseInt(carBookingForm.car_id)
    );
    const bookingData = {
      ...carBookingForm,
      car_name: selectedCar?.name || "",
    };

    const { data, error } = await supabase
      .from("car_schedule")
      .insert([bookingData])
      .select();

    if (error) {
      Alert.alert("Error", "Failed to book car");
      console.error(error);
      return;
    }

    Alert.alert("Success", "Car booked successfully!");
    setShowBookCarModal(false);
    setCarBookingForm({
      car_id: "",
      car_name: "",
      date: "",
      borrower: "",
      purpose: "",
      time: "",
      status: "pending",
    });
    fetchCarSchedule();
  };

  const handleAddCar = async () => {
    if (!carForm.name) {
      Alert.alert("Error", "Please enter car name");
      return;
    }

    const { data, error } = await supabase
      .from("cars")
      .insert([carForm])
      .select();

    if (error) {
      Alert.alert("Error", "Failed to add car");
      console.error(error);
      return;
    }

    Alert.alert("Success", "Car added successfully!");
    setShowAddCarModal(false);
    setCarForm({ name: "", color: "#3b82f6" });
    fetchCars();
  };

  const handleUpdateBookingStatus = async () => {
    if (!editingBooking) return;

    const { error } = await supabase
      .from("car_schedule")
      .update({ status: editingBooking.status })
      .eq("id", editingBooking.id);

    if (error) {
      Alert.alert("Error", "Failed to update status");
      console.error(error);
      return;
    }

    Alert.alert("Success", "Status updated successfully!");
    setShowEditStatusModal(false);
    setEditingBooking(null);
    fetchCarSchedule();
  };

  const openDatePicker = (mode) => {
    setPickerMode(mode);
    const currentForm = mode === "meeting" ? meetingForm : carBookingForm;
    if (currentForm.date) {
      setTempDate(formatDateForPicker(currentForm.date));
    } else {
      setTempDate(new Date());
    }
    setShowDatePicker(true);
  };

  const openStartTimePicker = (mode) => {
    setPickerMode(mode);
    const currentForm = mode === "meeting" ? meetingForm : carBookingForm;
    if (currentForm.time) {
      setTempStartTime(formatTimeForPicker(currentForm.time));
      // Also set end time from existing value
      const endTimeStr = currentForm.time.split("-")[1];
      if (endTimeStr) {
        const [hours, minutes] = endTimeStr.trim().split(":");
        const endTime = new Date();
        endTime.setHours(parseInt(hours), parseInt(minutes), 0);
        setTempEndTime(endTime);
      }
    } else {
      const now = new Date();
      setTempStartTime(now);
      // Set default end time 1 hour later
      const endTime = new Date(now);
      endTime.setHours(endTime.getHours() + 1);
      setTempEndTime(endTime);
    }
    setShowStartTimePicker(true);
  };

  const openEndTimePicker = (mode) => {
    setPickerMode(mode);
    const currentForm = mode === "meeting" ? meetingForm : carBookingForm;
    if (currentForm.time) {
      const endTimeStr = currentForm.time.split("-")[1];
      if (endTimeStr) {
        const [hours, minutes] = endTimeStr.trim().split(":");
        const endTime = new Date();
        endTime.setHours(parseInt(hours), parseInt(minutes), 0);
        setTempEndTime(endTime);
      }
      // Also load start time
      setTempStartTime(formatTimeForPicker(currentForm.time));
    } else {
      setTempEndTime(new Date());
    }
    setShowEndTimePicker(true);
  };

  const handleDateChange = (event, selectedDate) => {
    const currentDate = selectedDate || tempDate;
    setShowDatePicker(Platform.OS === "ios"); // Keep open on iOS, close on Android

    if (event.type === "set" && selectedDate) {
      const formatted = selectedDate.toISOString().split("T")[0];
      if (pickerMode === "meeting") {
        setMeetingForm({ ...meetingForm, date: formatted });
      } else {
        setCarBookingForm({ ...carBookingForm, date: formatted });
      }
      setTempDate(selectedDate);
    }

    if (event.type === "dismissed") {
      setShowDatePicker(false);
    }
  };

  const handleStartTimeChange = (event, selectedTime) => {
    setShowStartTimePicker(Platform.OS === "ios");

    if (event.type === "set" && selectedTime) {
      setTempStartTime(selectedTime);
      // Only update if we also have an end time
      if (tempEndTime) {
        updateTimeString(selectedTime, tempEndTime);
      } else {
        // Set end time 1 hour after start time
        const autoEndTime = new Date(selectedTime);
        autoEndTime.setHours(autoEndTime.getHours() + 1);
        setTempEndTime(autoEndTime);
        updateTimeString(selectedTime, autoEndTime);
      }
    }

    if (event.type === "dismissed") {
      setShowStartTimePicker(false);
    }
  };

  const handleEndTimeChange = (event, selectedTime) => {
    setShowEndTimePicker(Platform.OS === "ios");

    if (event.type === "set" && selectedTime) {
      setTempEndTime(selectedTime);
      updateTimeString(tempStartTime, selectedTime);
    }

    if (event.type === "dismissed") {
      setShowEndTimePicker(false);
    }
  };

  const updateTimeString = (start, end) => {
    const startStr = `${String(start.getHours()).padStart(2, "0")}:${String(
      start.getMinutes()
    ).padStart(2, "0")}`;
    const endStr = `${String(end.getHours()).padStart(2, "0")}:${String(
      end.getMinutes()
    ).padStart(2, "0")}`;
    const timeString = `${startStr}-${endStr}`;

    if (pickerMode === "meeting") {
      setMeetingForm({ ...meetingForm, time: timeString });
    } else {
      setCarBookingForm({ ...carBookingForm, time: timeString });
    }
  };

  const { daysInMonth, startingDayOfWeek, year, month } =
    getDaysInMonth(currentDate);

  const getEventsForDate = (day) => {
    const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(
      day
    ).padStart(2, "0")}`;
    const mayor = mayorSchedule.filter((e) => e.date === dateStr);
    // Filter out rescheduled car bookings from calendar view
    const car = carSchedule.filter(
      (e) => e.date === dateStr && e.status !== "rescheduled"
    );
    return { mayor, car, dateStr };
  };

  const todayStr = new Date().toISOString().split("T")[0];
  const todayMeetings = mayorSchedule.filter((e) => e.date === todayStr).length;
  const todayCarBookings = carSchedule.filter(
    (e) => e.date === todayStr && e.status !== "rescheduled"
  ).length;
  const availableCarsToday = cars.length - todayCarBookings;

  const monthNames = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];

  const handleDatePress = (dateStr, hasEvents) => {
    if (hasEvents) {
      setSelectedDate(dateStr);
      setShowModal(true);
    }
  };

  const changeMonth = (direction) => {
    setCurrentDate(new Date(year, month + direction, 1));
  };

  // Get summary for selected date
  const getDateSummary = (dateStr) => {
    if (!dateStr)
      return { meetings: 0, carBookings: 0, availableCars: cars.length };

    const meetings = mayorSchedule.filter((e) => e.date === dateStr).length;
    const bookings = carSchedule.filter(
      (e) => e.date === dateStr && e.status !== "rescheduled"
    ).length;
    const available = cars.length - bookings;

    return { meetings, carBookings: bookings, availableCars: available };
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centerContent]}>
        <ActivityIndicator size="large" color="#3b82f6" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Mayor's Office Dashboard</Text>
          <Text style={styles.headerSubtitle}>Schedule Management System</Text>
        </View>

        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Ionicons name="calendar" size={24} color="#3b82f6" />
            <Text style={styles.statLabel}>Today's Meetings</Text>
            <Text style={[styles.statValue, { color: "#3b82f6" }]}>
              {todayMeetings}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="car" size={24} color="#10b981" />
            <Text style={styles.statLabel}>Cars Available</Text>
            <Text style={[styles.statValue, { color: "#10b981" }]}>
              {availableCarsToday}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="time" size={24} color="#f59e0b" />
            <Text style={styles.statLabel}>Car Bookings</Text>
            <Text style={[styles.statValue, { color: "#f59e0b" }]}>
              {todayCarBookings}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="stats-chart" size={24} color="#8b5cf6" />
            <Text style={styles.statLabel}>Total Month</Text>
            <Text style={[styles.statValue, { color: "#8b5cf6" }]}>
              {mayorSchedule.length +
                carSchedule.filter((e) => e.status !== "rescheduled").length}
            </Text>
          </View>
        </View>

        <View style={styles.calendarHeader}>
          <View style={styles.monthNavigation}>
            <TouchableOpacity
              onPress={() => changeMonth(-1)}
              style={styles.navButton}
            >
              <Ionicons name="chevron-back" size={24} color="#374151" />
            </TouchableOpacity>
            <Text style={styles.monthTitle}>
              {monthNames[month]} {year}
            </Text>
            <TouchableOpacity
              onPress={() => changeMonth(1)}
              style={styles.navButton}
            >
              <Ionicons name="chevron-forward" size={24} color="#374151" />
            </TouchableOpacity>
          </View>

          <View style={styles.filterButtons}>
            <TouchableOpacity
              onPress={() => setViewMode("both")}
              style={[
                styles.filterButton,
                viewMode === "both" && styles.filterButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  viewMode === "both" && styles.filterButtonTextActive,
                ]}
              >
                Both
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setViewMode("mayor")}
              style={[
                styles.filterButton,
                viewMode === "mayor" && styles.filterButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  viewMode === "mayor" && styles.filterButtonTextActive,
                ]}
              >
                Mayor
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setViewMode("cars")}
              style={[
                styles.filterButton,
                viewMode === "cars" && styles.filterButtonActive,
              ]}
            >
              <Text
                style={[
                  styles.filterButtonText,
                  viewMode === "cars" && styles.filterButtonTextActive,
                ]}
              >
                Cars
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.calendar}>
          <View style={styles.weekRow}>
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
              <View key={day} style={styles.dayHeader}>
                <Text style={styles.dayHeaderText}>{day}</Text>
              </View>
            ))}
          </View>

          <View style={styles.daysContainer}>
            {Array.from({ length: startingDayOfWeek }).map((_, index) => (
              <View key={`empty-${index}`} style={styles.dayCell} />
            ))}

            {Array.from({ length: daysInMonth }).map((_, index) => {
              const day = index + 1;
              const { mayor, car, dateStr } = getEventsForDate(day);
              const isToday = dateStr === todayStr;
              const hasEvents =
                (viewMode === "both" && (mayor.length > 0 || car.length > 0)) ||
                (viewMode === "mayor" && mayor.length > 0) ||
                (viewMode === "cars" && car.length > 0);

              return (
                <TouchableOpacity
                  key={day}
                  onPress={() => handleDatePress(dateStr, hasEvents)}
                  style={[
                    styles.dayCell,
                    isToday && styles.todayCell,
                    hasEvents && styles.hasEventsCell,
                  ]}
                >
                  <Text style={[styles.dayNumber, isToday && styles.todayText]}>
                    {day}
                  </Text>
                  {(viewMode === "both" || viewMode === "mayor") &&
                    mayor.length > 0 && (
                      <View style={styles.mayorIndicator}>
                        <Text style={styles.indicatorText}>
                          {mayor.length}M
                        </Text>
                      </View>
                    )}
                  {(viewMode === "both" || viewMode === "cars") &&
                    car.length > 0 && (
                      <View style={styles.carIndicator}>
                        <Text style={styles.indicatorText}>{car.length}C</Text>
                      </View>
                    )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View style={styles.legendContainer}>
          <View style={styles.legendHeader}>
            <Text style={styles.legendTitle}>Car Fleet</Text>
            <TouchableOpacity
              style={styles.addCarButton}
              onPress={() => setShowAddCarModal(true)}
            >
              <Ionicons name="add-circle" size={24} color="#3b82f6" />
              <Text style={styles.addCarButtonText}>Add Car</Text>
            </TouchableOpacity>
          </View>
          {cars.map((car) => (
            <View key={car.id} style={styles.legendItem}>
              <View
                style={[styles.legendColor, { backgroundColor: car.color }]}
              />
              <Text style={styles.legendText}>{car.name}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Event Details Modal with Summary */}
      <Modal
        visible={showModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectedDate &&
                  new Date(selectedDate + "T00:00:00").toLocaleDateString(
                    "en-US",
                    {
                      weekday: "long",
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    }
                  )}
              </Text>
              <TouchableOpacity
                onPress={() => setShowModal(false)}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={28} color="#6b7280" />
              </TouchableOpacity>
            </View>

            {/* Date Summary */}
            {selectedDate && (
              <View style={styles.dateSummaryContainer}>
                <View style={styles.dateSummaryCard}>
                  <Ionicons name="calendar" size={20} color="#3b82f6" />
                  <Text style={styles.dateSummaryLabel}>Meetings</Text>
                  <Text style={styles.dateSummaryValue}>
                    {getDateSummary(selectedDate).meetings}
                  </Text>
                </View>
                <View style={styles.dateSummaryCard}>
                  <Ionicons name="car" size={20} color="#10b981" />
                  <Text style={styles.dateSummaryLabel}>Available</Text>
                  <Text style={styles.dateSummaryValue}>
                    {getDateSummary(selectedDate).availableCars}
                  </Text>
                </View>
                <View style={styles.dateSummaryCard}>
                  <Ionicons name="time" size={20} color="#f59e0b" />
                  <Text style={styles.dateSummaryLabel}>Bookings</Text>
                  <Text style={styles.dateSummaryValue}>
                    {getDateSummary(selectedDate).carBookings}
                  </Text>
                </View>
              </View>
            )}

            <ScrollView style={styles.modalScroll}>
              {(viewMode === "both" || viewMode === "mayor") &&
                mayorSchedule.filter((e) => e.date === selectedDate).length >
                  0 && (
                  <View style={styles.eventSection}>
                    <Text style={styles.eventSectionTitle}>
                      Mayor's Schedule
                    </Text>
                    {mayorSchedule
                      .filter((e) => e.date === selectedDate)
                      .map((event) => (
                        <View key={event.id} style={styles.mayorEvent}>
                          <Text style={styles.eventTitle}>{event.title}</Text>
                          <Text style={styles.eventDetail}>
                            ⏰ {event.time}
                          </Text>
                          <Text style={styles.eventDetail}>
                            📍 {event.location}
                          </Text>
                          {event.attended_by && (
                            <Text style={styles.eventDetail}>
                              👤 Attended by: {event.attended_by}
                            </Text>
                          )}
                        </View>
                      ))}
                  </View>
                )}

              {(viewMode === "both" || viewMode === "cars") &&
                carSchedule.filter(
                  (e) => e.date === selectedDate && e.status !== "rescheduled"
                ).length > 0 && (
                  <View style={styles.eventSection}>
                    <Text style={styles.eventSectionTitle}>Car Bookings</Text>
                    {carSchedule
                      .filter(
                        (e) =>
                          e.date === selectedDate && e.status !== "rescheduled"
                      )
                      .map((event) => {
                        const carInfo = cars.find((c) => c.id === event.car_id);
                        const statusInfo = statusOptions.find(
                          (s) => s.value === event.status
                        );
                        return (
                          <TouchableOpacity
                            key={event.id}
                            style={[
                              styles.carEvent,
                              { borderLeftColor: carInfo?.color },
                            ]}
                            onPress={() => {
                              setEditingBooking(event);
                              setShowEditStatusModal(true);
                            }}
                          >
                            <Text
                              style={[
                                styles.eventTitle,
                                { color: carInfo?.color },
                              ]}
                            >
                              {event.car_name}
                            </Text>
                            <Text style={styles.eventDetail}>
                              👤 {event.borrower}
                            </Text>
                            <Text style={styles.eventDetail}>
                              📋 {event.purpose}
                            </Text>
                            <Text style={styles.eventDetail}>
                              ⏰ {event.time}
                            </Text>
                            <View style={styles.statusBadge}>
                              <View
                                style={[
                                  styles.statusDot,
                                  { backgroundColor: statusInfo?.color },
                                ]}
                              />
                              <Text
                                style={[
                                  styles.statusText,
                                  { color: statusInfo?.color },
                                ]}
                              >
                                {statusInfo?.label}
                              </Text>
                            </View>
                            <Text style={styles.tapToEditHint}>
                              Tap to edit status
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                  </View>
                )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Meeting Modal */}
      <Modal
        visible={showAddMeetingModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddMeetingModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Add New Meeting</Text>
                  <TouchableOpacity
                    onPress={() => setShowAddMeetingModal(false)}
                    style={styles.closeButton}
                  >
                    <Ionicons name="close" size={28} color="#6b7280" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalScroll}>
                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Title *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter meeting title"
                      value={meetingForm.title}
                      onChangeText={(text) =>
                        setMeetingForm({ ...meetingForm, title: text })
                      }
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Date *</Text>
                    <TouchableOpacity
                      style={styles.datePickerButton}
                      onPress={() => openDatePicker("meeting")}
                    >
                      <Ionicons
                        name="calendar-outline"
                        size={20}
                        color="#6b7280"
                      />
                      <Text
                        style={[
                          styles.datePickerText,
                          !meetingForm.date && { color: "#9ca3af" },
                        ]}
                      >
                        {meetingForm.date || "Select date"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Time *</Text>
                    <View style={styles.timePickerRow}>
                      <TouchableOpacity
                        style={styles.timePickerButton}
                        onPress={() => openStartTimePicker("meeting")}
                      >
                        <Ionicons
                          name="time-outline"
                          size={20}
                          color="#6b7280"
                        />
                        <Text
                          style={[
                            styles.timePickerText,
                            !meetingForm.time && { color: "#9ca3af" },
                          ]}
                        >
                          {meetingForm.time
                            ? meetingForm.time.split("-")[0].trim()
                            : "Start time"}
                        </Text>
                      </TouchableOpacity>
                      <Text style={styles.timeSeparator}>-</Text>
                      <TouchableOpacity
                        style={styles.timePickerButton}
                        onPress={() => openEndTimePicker("meeting")}
                      >
                        <Ionicons
                          name="time-outline"
                          size={20}
                          color="#6b7280"
                        />
                        <Text
                          style={[
                            styles.timePickerText,
                            !meetingForm.time && { color: "#9ca3af" },
                          ]}
                        >
                          {meetingForm.time
                            ? meetingForm.time.split("-")[1].trim()
                            : "End time"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Location</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter location"
                      value={meetingForm.location}
                      onChangeText={(text) =>
                        setMeetingForm({ ...meetingForm, location: text })
                      }
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Attended By</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter attendees"
                      value={meetingForm.attended_by}
                      onChangeText={(text) =>
                        setMeetingForm({ ...meetingForm, attended_by: text })
                      }
                    />
                  </View>

                  <TouchableOpacity
                    style={styles.submitButton}
                    onPress={handleAddMeeting}
                  >
                    <Ionicons name="checkmark-circle" size={24} color="#fff" />
                    <Text style={styles.submitButtonText}>Add Meeting</Text>
                  </TouchableOpacity>
                </ScrollView>

                {/* Date Picker inside Meeting Modal */}
                {showDatePicker && pickerMode === "meeting" && (
                  <DateTimePicker
                    value={tempDate}
                    mode="date"
                    display="default"
                    onChange={handleDateChange}
                  />
                )}

                {/* Start Time Picker inside Meeting Modal */}
                {showStartTimePicker && pickerMode === "meeting" && (
                  <DateTimePicker
                    value={tempStartTime}
                    mode="time"
                    display="default"
                    onChange={handleStartTimeChange}
                  />
                )}

                {/* End Time Picker inside Meeting Modal */}
                {showEndTimePicker && pickerMode === "meeting" && (
                  <DateTimePicker
                    value={tempEndTime}
                    mode="time"
                    display="default"
                    onChange={handleEndTimeChange}
                  />
                )}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>

      {/* Book Car Modal */}
      <Modal
        visible={showBookCarModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBookCarModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Book a Car</Text>
                  <TouchableOpacity
                    onPress={() => setShowBookCarModal(false)}
                    style={styles.closeButton}
                  >
                    <Ionicons name="close" size={28} color="#6b7280" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalScroll}>
                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Select Car *</Text>
                    <View style={styles.carSelectContainer}>
                      {cars.map((car) => (
                        <TouchableOpacity
                          key={car.id}
                          style={[
                            styles.carSelectOption,
                            carBookingForm.car_id === car.id.toString() &&
                              styles.carSelectOptionActive,
                          ]}
                          onPress={() =>
                            setCarBookingForm({
                              ...carBookingForm,
                              car_id: car.id.toString(),
                            })
                          }
                        >
                          <View
                            style={[
                              styles.carColorIndicator,
                              { backgroundColor: car.color },
                            ]}
                          />
                          <Text style={styles.carSelectText}>{car.name}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Date *</Text>
                    <TouchableOpacity
                      style={styles.datePickerButton}
                      onPress={() => openDatePicker("car")}
                    >
                      <Ionicons
                        name="calendar-outline"
                        size={20}
                        color="#6b7280"
                      />
                      <Text
                        style={[
                          styles.datePickerText,
                          !carBookingForm.date && { color: "#9ca3af" },
                        ]}
                      >
                        {carBookingForm.date || "Select date"}
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Time *</Text>
                    <View style={styles.timePickerRow}>
                      <TouchableOpacity
                        style={styles.timePickerButton}
                        onPress={() => openStartTimePicker("car")}
                      >
                        <Ionicons
                          name="time-outline"
                          size={20}
                          color="#6b7280"
                        />
                        <Text
                          style={[
                            styles.timePickerText,
                            !carBookingForm.time && { color: "#9ca3af" },
                          ]}
                        >
                          {carBookingForm.time
                            ? carBookingForm.time.split("-")[0].trim()
                            : "Start time"}
                        </Text>
                      </TouchableOpacity>
                      <Text style={styles.timeSeparator}>-</Text>
                      <TouchableOpacity
                        style={styles.timePickerButton}
                        onPress={() => openEndTimePicker("car")}
                      >
                        <Ionicons
                          name="time-outline"
                          size={20}
                          color="#6b7280"
                        />
                        <Text
                          style={[
                            styles.timePickerText,
                            !carBookingForm.time && { color: "#9ca3af" },
                          ]}
                        >
                          {carBookingForm.time
                            ? carBookingForm.time.split("-")[1].trim()
                            : "End time"}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Borrower/Office *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter office name"
                      value={carBookingForm.borrower}
                      onChangeText={(text) =>
                        setCarBookingForm({ ...carBookingForm, borrower: text })
                      }
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Purpose *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Enter purpose"
                      value={carBookingForm.purpose}
                      onChangeText={(text) =>
                        setCarBookingForm({ ...carBookingForm, purpose: text })
                      }
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Status *</Text>
                    <View style={styles.statusSelectContainer}>
                      {statusOptions.map((option) => (
                        <TouchableOpacity
                          key={option.value}
                          style={[
                            styles.statusOption,
                            carBookingForm.status === option.value &&
                              styles.statusOptionActive,
                            { borderColor: option.color },
                          ]}
                          onPress={() =>
                            setCarBookingForm({
                              ...carBookingForm,
                              status: option.value,
                            })
                          }
                        >
                          <View
                            style={[
                              styles.statusDot,
                              { backgroundColor: option.color },
                            ]}
                          />
                          <Text style={styles.statusOptionText}>
                            {option.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.submitButton,
                      { backgroundColor: "#10b981" },
                    ]}
                    onPress={handleBookCar}
                  >
                    <Ionicons name="car" size={24} color="#fff" />
                    <Text style={styles.submitButtonText}>Book Car</Text>
                  </TouchableOpacity>
                </ScrollView>

                {/* Date Picker inside Car Booking Modal */}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
        {showDatePicker && (
          <Modal
            visible={true}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setShowDatePicker(false)}
          >
            <TouchableWithoutFeedback onPress={() => setShowDatePicker(false)}>
              <View style={styles.pickerModalOverlay}>
                <TouchableWithoutFeedback>
                  <View style={styles.pickerModalContent}>
                    <View style={styles.pickerModalHeader}>
                      <Text style={styles.pickerModalTitle}>Select Date</Text>
                      <TouchableOpacity
                        onPress={() => setShowDatePicker(false)}
                        style={styles.pickerCloseButton}
                      >
                        <Text style={styles.pickerDoneText}>Done</Text>
                      </TouchableOpacity>
                    </View>
                    <DateTimePicker
                      value={tempDate}
                      mode="date"
                      display="inline"
                      onChange={(event, selectedDate) => {
                        if (event.type === "set" && selectedDate) {
                          const formatted = selectedDate
                            .toISOString()
                            .split("T")[0];
                          if (pickerMode === "meeting") {
                            setMeetingForm({ ...meetingForm, date: formatted });
                          } else {
                            setCarBookingForm({
                              ...carBookingForm,
                              date: formatted,
                            });
                          }
                          setTempDate(selectedDate);
                          setShowDatePicker(false);
                        }
                      }}
                    />
                    {showStartTimePicker && (
                      <Modal
                        visible={true}
                        transparent={true}
                        animationType="fade"
                        onRequestClose={() => setShowStartTimePicker(false)}
                      >
                        <TouchableWithoutFeedback
                          onPress={() => setShowStartTimePicker(false)}
                        >
                          <View style={styles.pickerModalOverlay}>
                            <TouchableWithoutFeedback>
                              <View style={styles.pickerModalContent}>
                                <View style={styles.pickerModalHeader}>
                                  <Text style={styles.pickerModalTitle}>
                                    Select Start Time
                                  </Text>
                                  <TouchableOpacity
                                    onPress={() => {
                                      // Update time string and close
                                      if (tempStartTime && tempEndTime) {
                                        updateTimeString(
                                          tempStartTime,
                                          tempEndTime
                                        );
                                      }
                                      setShowStartTimePicker(false);
                                    }}
                                    style={styles.pickerCloseButton}
                                  >
                                    <Text style={styles.pickerDoneText}>
                                      Done
                                    </Text>
                                  </TouchableOpacity>
                                </View>
                                <DateTimePicker
                                  value={tempStartTime}
                                  mode="time"
                                  display="inline"
                                  onChange={(event, selectedTime) => {
                                    if (event.type === "set" && selectedTime) {
                                      setTempStartTime(selectedTime);
                                      // Auto-set end time 1 hour later if not set
                                      if (
                                        !tempEndTime ||
                                        tempEndTime <= selectedTime
                                      ) {
                                        const autoEndTime = new Date(
                                          selectedTime
                                        );
                                        autoEndTime.setHours(
                                          autoEndTime.getHours() + 1
                                        );
                                        setTempEndTime(autoEndTime);
                                      }
                                    }
                                  }}
                                />
                              </View>
                            </TouchableWithoutFeedback>
                          </View>
                        </TouchableWithoutFeedback>
                      </Modal>
                    )}
                    {showEndTimePicker && (
                      <Modal
                        visible={true}
                        transparent={true}
                        animationType="fade"
                        onRequestClose={() => setShowEndTimePicker(false)}
                      >
                        <TouchableWithoutFeedback
                          onPress={() => setShowEndTimePicker(false)}
                        >
                          <View style={styles.pickerModalOverlay}>
                            <TouchableWithoutFeedback>
                              <View style={styles.pickerModalContent}>
                                <View style={styles.pickerModalHeader}>
                                  <Text style={styles.pickerModalTitle}>
                                    Select End Time
                                  </Text>
                                  <TouchableOpacity
                                    onPress={() => {
                                      // Update time string and close
                                      if (tempStartTime && tempEndTime) {
                                        updateTimeString(
                                          tempStartTime,
                                          tempEndTime
                                        );
                                      }
                                      setShowEndTimePicker(false);
                                    }}
                                    style={styles.pickerCloseButton}
                                  >
                                    <Text style={styles.pickerDoneText}>
                                      Done
                                    </Text>
                                  </TouchableOpacity>
                                </View>
                                <DateTimePicker
                                  value={tempEndTime}
                                  mode="time"
                                  display="inline"
                                  onChange={(event, selectedTime) => {
                                    if (event.type === "set" && selectedTime) {
                                      setTempEndTime(selectedTime);
                                    }
                                  }}
                                />
                              </View>
                            </TouchableWithoutFeedback>
                          </View>
                        </TouchableWithoutFeedback>
                      </Modal>
                    )}
                  </View>
                </TouchableWithoutFeedback>
              </View>
            </TouchableWithoutFeedback>
          </Modal>
        )}
      </Modal>

      {/* Add Car Modal */}
      <Modal
        visible={showAddCarModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddCarModal(false)}
      >
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <View style={styles.modalOverlay}>
              <View style={styles.modalContent}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Add New Car</Text>
                  <TouchableOpacity
                    onPress={() => setShowAddCarModal(false)}
                    style={styles.closeButton}
                  >
                    <Ionicons name="close" size={28} color="#6b7280" />
                  </TouchableOpacity>
                </View>

                <ScrollView style={styles.modalScroll}>
                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Car Name *</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="e.g., Car 5 - Honda Accord"
                      value={carForm.name}
                      onChangeText={(text) =>
                        setCarForm({ ...carForm, name: text })
                      }
                    />
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Select Color *</Text>
                    <View style={styles.colorSelectContainer}>
                      {carColors.map((color) => (
                        <TouchableOpacity
                          key={color}
                          style={[
                            styles.colorOption,
                            { backgroundColor: color },
                            carForm.color === color && styles.colorOptionActive,
                          ]}
                          onPress={() => setCarForm({ ...carForm, color })}
                        >
                          {carForm.color === color && (
                            <Ionicons name="checkmark" size={24} color="#fff" />
                          )}
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.submitButton,
                      { backgroundColor: "#3b82f6" },
                    ]}
                    onPress={handleAddCar}
                  >
                    <Ionicons name="car" size={24} color="#fff" />
                    <Text style={styles.submitButtonText}>Add Car</Text>
                  </TouchableOpacity>
                </ScrollView>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>

      {/* Edit Status Modal */}
      <Modal
        visible={showEditStatusModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEditStatusModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { maxHeight: "60%" }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Update Booking Status</Text>
              <TouchableOpacity
                onPress={() => {
                  setShowEditStatusModal(false);
                  setEditingBooking(null);
                }}
                style={styles.closeButton}
              >
                <Ionicons name="close" size={28} color="#6b7280" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll}>
              {editingBooking && (
                <>
                  <View style={styles.editBookingInfo}>
                    <Text style={styles.editBookingTitle}>
                      {editingBooking.car_name}
                    </Text>
                    <Text style={styles.editBookingDetail}>
                      {editingBooking.borrower}
                    </Text>
                    <Text style={styles.editBookingDetail}>
                      {editingBooking.purpose}
                    </Text>
                  </View>

                  <View style={styles.formGroup}>
                    <Text style={styles.label}>Change Status</Text>
                    <View style={styles.statusSelectContainer}>
                      {statusOptions.map((option) => (
                        <TouchableOpacity
                          key={option.value}
                          style={[
                            styles.statusOption,
                            editingBooking.status === option.value &&
                              styles.statusOptionActive,
                            { borderColor: option.color },
                          ]}
                          onPress={() =>
                            setEditingBooking({
                              ...editingBooking,
                              status: option.value,
                            })
                          }
                        >
                          <View
                            style={[
                              styles.statusDot,
                              { backgroundColor: option.color },
                            ]}
                          />
                          <Text style={styles.statusOptionText}>
                            {option.label}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>

                  <TouchableOpacity
                    style={[
                      styles.submitButton,
                      { backgroundColor: "#3b82f6" },
                    ]}
                    onPress={handleUpdateBookingStatus}
                  >
                    <Ionicons name="checkmark-circle" size={24} color="#fff" />
                    <Text style={styles.submitButtonText}>Update Status</Text>
                  </TouchableOpacity>
                </>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Floating Action Buttons */}
      <View style={styles.fabContainer}>
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: "#8b5cf6" }]}
          onPress={() => setShowAddMeetingModal(true)}
        >
          <Ionicons name="calendar-outline" size={24} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.fab, { backgroundColor: "#10b981" }]}
          onPress={() => setShowBookCarModal(true)}
        >
          <Ionicons name="car-outline" size={24} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#f3f4f6" },
  centerContent: { justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 12, fontSize: 16, color: "#6b7280" },
  header: {
    backgroundColor: "#fff",
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#1f2937",
    marginBottom: 4,
  },
  headerSubtitle: { fontSize: 14, color: "#6b7280" },
  statsContainer: {
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 16,
    gap: 12,
  },
  statCard: {
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 16,
    width: (width - 44) / 2,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  statLabel: { fontSize: 12, color: "#6b7280", marginTop: 8, marginBottom: 4 },
  statValue: { fontSize: 28, fontWeight: "bold" },
  calendarHeader: {
    backgroundColor: "#fff",
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  monthNavigation: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    gap: 16,
  },
  navButton: { backgroundColor: "#f3f4f6", padding: 8, borderRadius: 8 },
  monthTitle: { fontSize: 18, fontWeight: "bold" },
  filterButtons: { flexDirection: "row", gap: 8 },
  filterButton: {
    flex: 1,
    paddingVertical: 10,
    backgroundColor: "#f3f4f6",
    borderRadius: 8,
    alignItems: "center",
  },
  filterButtonActive: { backgroundColor: "#3b82f6" },
  filterButtonText: { color: "#6b7280", fontWeight: "600" },
  filterButtonTextActive: { color: "#fff" },
  calendar: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    padding: 8,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  weekRow: { flexDirection: "row", marginBottom: 8 },
  dayHeader: { flex: 1, alignItems: "center", paddingVertical: 8 },
  dayHeaderText: { fontSize: 12, fontWeight: "600", color: "#6b7280" },
  daysContainer: { flexDirection: "row", flexWrap: "wrap" },
  dayCell: {
    width: (width - 64) / 7,
    aspectRatio: 1,
    padding: 4,
    margin: 1,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    justifyContent: "flex-start",
    alignItems: "center",
  },
  todayCell: {
    borderWidth: 2,
    borderColor: "#3b82f6",
    backgroundColor: "#eff6ff",
  },
  hasEventsCell: { backgroundColor: "#f9fafb" },
  dayNumber: { fontSize: 12, fontWeight: "600", marginBottom: 2 },
  todayText: { color: "#3b82f6" },
  mayorIndicator: {
    backgroundColor: "#ddd6fe",
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    marginTop: 2,
  },
  carIndicator: {
    backgroundColor: "#d1fae5",
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
    marginTop: 2,
  },
  indicatorText: { fontSize: 8, fontWeight: "bold" },
  legendContainer: {
    backgroundColor: "#fff",
    marginHorizontal: 16,
    marginBottom: 100,
    borderRadius: 12,
    padding: 16,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 3,
  },
  legendHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 12,
  },
  legendTitle: { fontSize: 16, fontWeight: "bold" },
  addCarButton: { flexDirection: "row", alignItems: "center", gap: 4 },
  addCarButtonText: { color: "#3b82f6", fontWeight: "600", fontSize: 14 },
  legendItem: { flexDirection: "row", alignItems: "center", marginBottom: 8 },
  legendColor: { width: 16, height: 16, borderRadius: 4, marginRight: 8 },
  legendText: { fontSize: 14, color: "#4b5563" },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  modalTitle: { fontSize: 18, fontWeight: "bold", flex: 1 },
  closeButton: { padding: 8 },
  modalScroll: { padding: 20 },
  dateSummaryContainer: {
    flexDirection: "row",
    padding: 16,
    gap: 12,
    backgroundColor: "#f9fafb",
  },
  dateSummaryCard: {
    flex: 1,
    alignItems: "center",
    backgroundColor: "#fff",
    padding: 12,
    borderRadius: 8,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 2,
    elevation: 1,
  },
  dateSummaryLabel: { fontSize: 11, color: "#6b7280", marginTop: 4 },
  dateSummaryValue: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#1f2937",
    marginTop: 2,
  },
  eventSection: { marginBottom: 24 },
  eventSectionTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#6b7280",
    marginBottom: 12,
  },
  mayorEvent: {
    backgroundColor: "#f3e8ff",
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: "#8b5cf6",
    marginBottom: 8,
  },
  carEvent: {
    backgroundColor: "#ecfdf5",
    padding: 12,
    borderRadius: 8,
    borderLeftWidth: 4,
    marginBottom: 8,
  },
  eventTitle: { fontSize: 16, fontWeight: "bold", marginBottom: 4 },
  eventDetail: { fontSize: 13, color: "#6b7280", marginTop: 2 },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 8,
    gap: 6,
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 12, fontWeight: "600" },
  tapToEditHint: {
    fontSize: 11,
    color: "#9ca3af",
    fontStyle: "italic",
    marginTop: 4,
  },
  formGroup: { marginBottom: 20 },
  label: { fontSize: 14, fontWeight: "600", color: "#374151", marginBottom: 8 },
  input: {
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  datePickerButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  datePickerText: { fontSize: 16, color: "#374151" },
  timePickerRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  timePickerButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderWidth: 1,
    borderColor: "#d1d5db",
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  timePickerText: { fontSize: 16, color: "#374151" },
  timeSeparator: { fontSize: 18, color: "#6b7280", fontWeight: "bold" },
  carSelectContainer: { gap: 8 },
  carSelectOption: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderWidth: 2,
    borderColor: "#e5e7eb",
    borderRadius: 8,
    padding: 12,
  },
  carSelectOptionActive: { borderColor: "#3b82f6", backgroundColor: "#eff6ff" },
  carColorIndicator: {
    width: 20,
    height: 20,
    borderRadius: 4,
    marginRight: 12,
  },
  carSelectText: { fontSize: 14, color: "#374151", fontWeight: "500" },
  statusSelectContainer: { gap: 8 },
  statusOption: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f9fafb",
    borderWidth: 2,
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  statusOptionActive: { backgroundColor: "#eff6ff" },
  statusOptionText: { fontSize: 14, color: "#374151", fontWeight: "500" },
  colorSelectContainer: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  colorOption: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "transparent",
  },
  colorOptionActive: {
    borderColor: "#fff",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 4,
  },
  editBookingInfo: {
    backgroundColor: "#f9fafb",
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  editBookingTitle: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#1f2937",
    marginBottom: 4,
  },
  editBookingDetail: { fontSize: 14, color: "#6b7280", marginTop: 2 },
  submitButton: {
    backgroundColor: "#8b5cf6",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
    gap: 8,
  },
  submitButtonText: { color: "#fff", fontSize: 16, fontWeight: "bold" },
  fabContainer: { position: "absolute", bottom: 20, right: 20, gap: 12 },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 8,
  },
  pickerModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  pickerModalContent: {
    backgroundColor: "#fff",
    borderRadius: 16,
    padding: 20,
    width: "90%",
    maxWidth: 400,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 8,
    elevation: 8,
  },
  pickerModalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  pickerModalTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#1f2937",
  },
  pickerCloseButton: {
    padding: 4,
  },
  pickerDoneText: {
    fontSize: 16,
    color: "#3b82f6",
    fontWeight: "600",
  },
});
