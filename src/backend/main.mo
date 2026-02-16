import Map "mo:core/Map";
import Array "mo:core/Array";
import Runtime "mo:core/Runtime";
import Time "mo:core/Time";
import Principal "mo:core/Principal";
import Text "mo:core/Text";
import Iter "mo:core/Iter";
import List "mo:core/List";
import AccessControl "authorization/access-control";
import MixinAuthorization "authorization/MixinAuthorization";

actor {
  // --- AUTHORIZATION SYSTEM ---
  let accessControlState = AccessControl.initState();
  include MixinAuthorization(accessControlState);

  public type UserProfile = {
    userName : Text;
  };

  let userProfiles = Map.empty<Principal, UserProfile>();

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // --- USER INFO SYSTEM ---
  type UserInfo = {
    owner : Principal;
    decryptedId : Text;
    siteUrl : Text;
    deploymentTarget : Text;
  };

  let userInfos = Map.empty<Text, UserInfo>();

  public shared ({ caller }) func addUserInfo(id : Text, siteUrl : Text, deploymentTarget : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can add user info");
    };
    switch (userInfos.get(id)) {
      case (?_) { Runtime.trap("User already exists") };
      case (null) {
        let userInfo : UserInfo = {
          owner = caller;
          decryptedId = id;
          siteUrl;
          deploymentTarget;
        };
        userInfos.add(id, userInfo);
      };
    };
  };

  public shared ({ caller }) func removeUserInfo(id : Text) : async () {
    if (not AccessControl.hasPermission(accessControlState, caller, #user)) {
      Runtime.trap("Unauthorized: Only authenticated users can remove user info");
    };
    switch (userInfos.get(id)) {
      case (null) { Runtime.trap("User not registered yet") };
      case (?userInfo) {
        if (caller != userInfo.owner and not AccessControl.isAdmin(accessControlState, caller)) {
          Runtime.trap("You are not the owner of this info and cannot remove it");
        };
        userInfos.remove(id);
      };
    };
  };

  public query ({ caller }) func isUserRegistered(id : Text) : async Bool {
    userInfos.containsKey(id);
  };

  public query ({ caller }) func getUserSiteUrl(id : Text) : async Text {
    switch (userInfos.get(id)) {
      case (null) { Runtime.trap("User does not exist.") };
      case (?userInfo) { userInfo.siteUrl };
    };
  };

  public query ({ caller }) func getUserDeploymentTarget(id : Text) : async Text {
    switch (userInfos.get(id)) {
      case (null) { Runtime.trap("User does not exist") };
      case (?userInfo) { userInfo.deploymentTarget };
    };
  };

  // --- CHAT SYSTEM ---
  type Message = {
    author : Text;
    content : Text;
    timestamp : Time.Time;
    deliveredTo : Map.Map<Text, Time.Time>;
    readBy : Map.Map<Text, Time.Time>;
  };

  public type MessageView = {
    author : Text;
    content : Text;
    timestamp : Time.Time;
    deliveredTo : [(Text, Time.Time)];
    readBy : [(Text, Time.Time)];
  };

  type ChatState = {
    messages : List.List<Message>;
    userLastSeen : Map.Map<Text, Time.Time>;
    started : Bool;
  };

  let chatState = Map.empty<Text, ChatState>();

  let passcodeToUser = Map.empty<Text, Text>();

  func initPasscodes() {
    passcodeToUser.add("abcd-secret", "abcd");
    passcodeToUser.add("wxyz-secret", "wxyz");
    passcodeToUser.add("admin-secret", "admin");
  };

  initPasscodes();

  func getChatState(_id : Text) : ChatState {
    switch (chatState.get("chat")) {
      case (null) {
        {
          messages = List.empty<Message>();
          userLastSeen = Map.empty<Text, Time.Time>();
          started = false;
        };
      };
      case (?existingState) { existingState };
    };
  };

  func updateChatState(_id : Text, newState : ChatState) {
    chatState.add("chat", newState);
  };

  public shared ({ caller }) func authenticateChatSession(passcode : Text) : async ?Text {
    switch (passcodeToUser.get(passcode)) {
      case (null) { null };
      case (?userId) {
        let currentState = getChatState("chat");
        if (not currentState.started) {
          let welcomeMessage : Message = {
            author = "abcd";
            content = "Hi there! :wave: \n\nHow did you like the live demo?";
            timestamp = Time.now();
            deliveredTo = Map.empty<Text, Time.Time>();
            readBy = Map.empty<Text, Time.Time>();
          };
          currentState.messages.add(welcomeMessage);
          updateChatState("chat", { currentState with started = true });
        };
        ?userId;
      };
    };
  };

  public shared ({ caller }) func sendMessage(passcode : Text, content : Text) : async () {
    // Verify passcode
    let userId = switch (passcodeToUser.get(passcode)) {
      case (null) { Runtime.trap("Unauthorized: Invalid passcode") };
      case (?id) { id };
    };

    let currentState = getChatState("chat");
    let newMessage : Message = {
      author = userId;
      content;
      timestamp = Time.now();
      deliveredTo = Map.empty<Text, Time.Time>();
      readBy = Map.empty<Text, Time.Time>();
    };
    currentState.messages.add(newMessage);
    updateChatState("chat", currentState);
  };

  func toMessageView(message : Message) : MessageView {
    {
      message with
      deliveredTo = message.deliveredTo.entries().toArray();
      readBy = message.readBy.entries().toArray();
    };
  };

  public query ({ caller }) func fetchMessages(passcode : Text, offset : Nat, limit : Nat) : async [MessageView] {
    let userId = switch (passcodeToUser.get(passcode)) {
      case (null) { Runtime.trap("Unauthorized: Invalid passcode") };
      case (?id) { id };
    };

    let currentState = getChatState("chat");
    let messagesArray = currentState.messages.toArray();
    if (offset >= messagesArray.size()) {
      return [];
    };
    let endIndex = if (offset + limit > messagesArray.size()) {
      messagesArray.size();
    } else {
      offset + limit;
    };
    let slicedMessages = Array.tabulate(
      endIndex - offset,
      func(i) { messagesArray[offset + i] },
    );
    slicedMessages.map(toMessageView);
  };

  /// Fetches the latest messages from the chat.
  /// This function returns the newest messages (with lower indices) first.
  public query ({ caller }) func fetchLatestMessages(passcode : Text, limit : Nat) : async [MessageView] {
    let userId = switch (passcodeToUser.get(passcode)) {
      case (null) { Runtime.trap("Unauthorized: Invalid passcode") };
      case (?id) { id };
    };

    let currentState = getChatState("chat");
    let messagesArray = currentState.messages.toArray();
    let totalMessages = messagesArray.size();

    if (totalMessages == 0) { return [] };

    let sliceSize = if (limit > totalMessages) { totalMessages } else { limit };
    let startIndex = if (totalMessages > sliceSize) { totalMessages - sliceSize } else { 0 };
    let slicedMessages = Array.tabulate(
      sliceSize,
      func(i) { messagesArray[startIndex + i] },
    );
    slicedMessages.map(toMessageView);
  };

  public shared ({ caller }) func markMessagesDelivered(passcode : Text) : async () {
    let userId = switch (passcodeToUser.get(passcode)) {
      case (null) { Runtime.trap("Unauthorized: Invalid passcode") };
      case (?id) { id };
    };

    let currentState = getChatState("chat");
    let messagesArray = currentState.messages.toArray();
    let updatedMessages = messagesArray.map(
      func(message) {
        if (message.author != userId) {
          let deliveredTo = message.deliveredTo;
          deliveredTo.add(userId, Time.now());
          { message with deliveredTo };
        } else {
          message;
        };
      }
    );
    currentState.messages.clear();
    for (msg in updatedMessages.vals()) {
      currentState.messages.add(msg);
    };
    updateChatState("chat", currentState);
  };

  public shared ({ caller }) func markMessagesRead(passcode : Text) : async () {
    let userId = switch (passcodeToUser.get(passcode)) {
      case (null) { Runtime.trap("Unauthorized: Invalid passcode") };
      case (?id) { id };
    };

    let currentState = getChatState("chat");
    let messagesArray = currentState.messages.toArray();
    let updatedMessages = messagesArray.map(
      func(message) {
        if (message.author != userId) {
          let readBy = message.readBy;
          readBy.add(userId, Time.now());
          { message with readBy };
        } else {
          message;
        };
      }
    );
    currentState.messages.clear();
    for (msg in updatedMessages.vals()) {
      currentState.messages.add(msg);
    };
    updateChatState("chat", currentState);
  };

  public shared ({ caller }) func updateLastSeen(passcode : Text) : async () {
    let userId = switch (passcodeToUser.get(passcode)) {
      case (null) { Runtime.trap("Unauthorized: Invalid passcode") };
      case (?id) { id };
    };

    let currentState = getChatState("chat");
    currentState.userLastSeen.add(userId, Time.now());
    updateChatState("chat", currentState);
  };

  public query ({ caller }) func getLastSeen(passcode : Text) : async [(Text, Time.Time)] {
    let userId = switch (passcodeToUser.get(passcode)) {
      case (null) { Runtime.trap("Unauthorized: Invalid passcode") };
      case (?id) { id };
    };

    let currentState = getChatState("chat");
    currentState.userLastSeen.entries().toArray();
  };

  public shared ({ caller }) func deleteChatData() : async () {
    if (not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Only admins can delete chat data");
    };
    clearChatState();
  };

  public shared ({ caller }) func deleteChatDataWithPasscode(passcode : Text) : async () {
    // Verify passcode maps to admin user
    let userId = switch (passcodeToUser.get(passcode)) {
      case (null) { Runtime.trap("Unauthorized: Invalid passcode") };
      case (?id) { id };
    };

    // Verify the user is admin
    if (userId != "admin") {
      Runtime.trap("Unauthorized: Only admins can delete chat data");
    };

    clearChatState();
  };

  func clearChatState() {
    let emptyMessages = List.empty<Message>();
    let emptyLastSeen = Map.empty<Text, Time.Time>();
    updateChatState(
      "chat",
      {
        messages = emptyMessages;
        userLastSeen = emptyLastSeen;
        started = false;
      },
    );
  };
};
