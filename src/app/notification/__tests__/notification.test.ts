import { Platform } from "react-native";
import notifee, { AuthorizationStatus } from "react-native-notify-kit";
import { nativeFeedback } from "../../feedback";
import { initNotification } from "../notification";

jest.mock("react-native-notify-kit", () => ({
  __esModule: true,
  default: {
    getNotificationSettings: jest.fn(),
    requestPermission: jest.fn(),
    createChannel: jest.fn(),
    isChannelBlocked: jest.fn(),
    getTriggerNotificationIds: jest.fn(),
    cancelTriggerNotification: jest.fn(),
    createTriggerNotification: jest.fn(),
  },
  AlarmType: { SET_EXACT_AND_ALLOW_WHILE_IDLE: 1 },
  AndroidDefaults: { ALL: 1 },
  AndroidImportance: { HIGH: 4 },
  AuthorizationStatus: {
    NOT_DETERMINED: 0,
    DENIED: 1,
    AUTHORIZED: 2,
    PROVISIONAL: 3,
  },
  RepeatFrequency: { DAILY: 1 },
  TriggerType: { TIMESTAMP: 0 },
}));

const notification = notifee as jest.Mocked<typeof notifee>;
const originalPlatform = Platform.OS;

beforeAll(() => {
  Object.defineProperty(Platform, "OS", {
    configurable: true,
    value: "android",
  });
});

afterAll(() => {
  Object.defineProperty(Platform, "OS", {
    configurable: true,
    value: originalPlatform,
  });
});

beforeEach(() => {
  jest.clearAllMocks();
  notification.createChannel.mockResolvedValue("expenses");
  notification.isChannelBlocked.mockResolvedValue(false);
  notification.getTriggerNotificationIds.mockResolvedValue([]);
  notification.cancelTriggerNotification.mockResolvedValue(undefined);
  notification.createTriggerNotification.mockResolvedValue(
    "expense-morning-reminder",
  );
});

it("requests permission once and does not schedule reminders when permission is denied", async () => {
  // Arrange
  notification.getNotificationSettings.mockResolvedValue({
    authorizationStatus: AuthorizationStatus.NOT_DETERMINED,
  } as never);
  notification.requestPermission.mockResolvedValue({
    authorizationStatus: AuthorizationStatus.DENIED,
  } as never);
  const showError = jest
    .spyOn(nativeFeedback, "showError")
    .mockImplementation(() => {});

  try {
    // Act
    await initNotification();

    // Assert
    expect(notification.requestPermission).toHaveBeenCalledTimes(1);
    expect(notification.createTriggerNotification).not.toHaveBeenCalled();
    expect(showError).toHaveBeenCalledWith(
      expect.stringContaining("izin notifikasi"),
    );
  } finally {
    showError.mockRestore();
  }
});

it("does not schedule reminders when the Android channel is blocked", async () => {
  // Arrange
  notification.getNotificationSettings.mockResolvedValue({
    authorizationStatus: AuthorizationStatus.AUTHORIZED,
  } as never);
  notification.isChannelBlocked.mockResolvedValue(true);
  const showError = jest
    .spyOn(nativeFeedback, "showError")
    .mockImplementation(() => {});

  try {
    // Act
    await initNotification();

    // Assert
    expect(notification.createChannel).toHaveBeenCalledWith(
      expect.objectContaining({ id: "expenses" }),
    );
    expect(notification.createTriggerNotification).not.toHaveBeenCalled();
    expect(showError).toHaveBeenCalledWith(expect.stringContaining("channel"));
  } finally {
    showError.mockRestore();
  }
});

it("replaces existing Moniq alarms and schedules both daily reminders", async () => {
  // Arrange
  notification.getNotificationSettings.mockResolvedValue({
    authorizationStatus: AuthorizationStatus.AUTHORIZED,
  } as never);
  notification.getTriggerNotificationIds.mockResolvedValue([
    "expense-morning-reminder",
    "other-app-alarm",
  ]);

  // Act
  await initNotification();

  // Assert
  expect(notification.cancelTriggerNotification).toHaveBeenCalledTimes(1);
  expect(notification.cancelTriggerNotification).toHaveBeenCalledWith(
    "expense-morning-reminder",
  );
  expect(notification.createTriggerNotification).toHaveBeenCalledTimes(2);
  expect(notification.createTriggerNotification).toHaveBeenCalledWith(
    expect.objectContaining({ id: "expense-morning-reminder" }),
    expect.objectContaining({ repeatFrequency: 1 }),
  );
  expect(notification.createTriggerNotification).toHaveBeenCalledWith(
    expect.objectContaining({ id: "expense-evening-reminder" }),
    expect.objectContaining({ repeatFrequency: 1 }),
  );
});
