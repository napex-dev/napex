public class SbUrlOld {
    public static String host() {
        return URL.getSalesforceBaseUrl().getHost();
    }

    public class Nested {
        public String protocol() {
            return URL.getSalesforceBaseUrl().getProtocol();
        }
    }
}
