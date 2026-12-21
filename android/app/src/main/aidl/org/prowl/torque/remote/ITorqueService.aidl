package org.prowl.torque.remote;

interface ITorqueService {
    int getVersion();
    boolean isConnectedToECU();
    int getProtocolNumber();
    String getProtocolName();
    String[] listAllPIDs();
    String[] listActivePIDs();
    String[] listECUSupportedPIDs();
    float[] getPIDValues(in String[] pids);
    String[] getPIDInformation(in String[] pidIDs);
    long[] getPIDUpdateTime(in String[] pidIDs);
    String getPIDRawResponse(String obdCommand);
    boolean hasFullPermissions();
    String sendCommandGetResponse(String header, String command);
    boolean sendPIDDataV2(String pluginName, in String[] names, in String[] shortNames, in String[] modeAndPids, in String[] equations, in float[] mins, in float[] maxs, in String[] units);
    boolean sendPIDDataPrivateV2(String pluginName, in String[] names, in String[] shortNames, in String[] modeAndPids, in String[] equations, in float[] mins, in float[] maxs, in String[] units);
    boolean setPIDInformation(String name, String shortName, String unit, float value, String stringValue);
    boolean requestExclusiveLock(String pluginName);
    boolean releaseExclusiveLock(String pluginName, boolean startDiagnostic);
    String[] getVehicleProfileInformation();
    boolean storeInProfile(String key, String value);
    String retrieveProfileData(String key);
    float getPIDReadSpeed();
    int getConfiguredSpeed();
    int getDataErrorCount();
    boolean isFileLoggingEnabled();
    boolean isWebLoggingEnabled();
    int getNumberOfLoggedItems();
    String getPreferredUnit(String unit);
    String translate(String text);
}
