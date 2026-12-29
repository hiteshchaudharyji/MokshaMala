package com.example.login.security;

/**
 * Parses minimal browser and OS labels from User-Agent headers for login analytics.
 */
public final class UserAgentParser {

    public record ClientDevice(String browser, String os) {}

    private UserAgentParser() {}

    public static ClientDevice parse(String userAgent) {
        if (userAgent == null || userAgent.isBlank()) {
            return new ClientDevice("Unknown browser", "Unknown device");
        }
        String ua = userAgent.toLowerCase();

        String browser;
        if (ua.contains("edg/")) browser = "Edge";
        else if (ua.contains("opr/") || ua.contains("opera")) browser = "Opera";
        else if (ua.contains("chrome/") && !ua.contains("edg/")) browser = "Chrome";
        else if (ua.contains("firefox/")) browser = "Firefox";
        else if (ua.contains("safari/") && !ua.contains("chrome/")) browser = "Safari";
        else browser = "Web browser";

        String os;
        if (ua.contains("android")) os = "Android";
        else if (ua.contains("iphone") || ua.contains("ipad") || ua.contains("ipod")) os = "iOS";
        else if (ua.contains("windows")) os = "Windows";
        else if (ua.contains("mac os x") || ua.contains("macintosh")) os = "macOS";
        else if (ua.contains("linux")) os = "Linux";
        else os = "Unknown OS";

        return new ClientDevice(browser, os);
    }
}
