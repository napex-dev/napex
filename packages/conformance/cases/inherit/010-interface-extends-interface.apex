interface Readable {
    String read();
}
interface ReadWrite extends Readable {
    void write(String s);
}
class Buffer implements ReadWrite {
    String data = '';
    public String read() {
        return data;
    }
    public void write(String s) {
        data += s;
    }
}
ReadWrite rw = new Buffer();
rw.write('ab');
rw.write('c');
Readable r = rw;
System.debug(r.read());
