public class Exc_CodedException extends Exception {
    public Integer code;
    public Exc_CodedException(String message, Integer code) {
        this(message);
        this.code = code;
    }
    public Integer getCode() {
        return code;
    }
}
