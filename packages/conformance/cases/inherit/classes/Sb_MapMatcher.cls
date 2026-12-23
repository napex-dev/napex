public class Sb_MapMatcher {
    public interface Matcher {}
    public interface Rec {
        String w(Map<SObjectField, Object> v);
        String w(Map<SObjectField, Matcher> v);
    }
}
