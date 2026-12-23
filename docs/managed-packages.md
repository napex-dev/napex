# Managed packages

A managed package's code is hidden, so Napex cannot run it. It runs a **stub** built from the package's global signatures instead. To decide what the package does, write a **fake** in Apex. See docs/adr/0007 for the design.

Neither command writes into `force-app`, so nothing is deployed: you choose where the files go, and name them with project flags, usually in a [`.napexrc`](configuration.md#napexrc).

## 1. Add the package

```
napex package add Nebula --target-org <org-alias> --output napex-packages/Nebula.signatures.json
```

- Reads the package's signatures from any org where it is installed. It only reads, so a sandbox is enough.
- Writes them to the file `--output` names. The file can be committed.
- Add one package at a time per org: with two at once, the org can return classes without their symbol tables, and the command retries and then stops.
- Load it on every run with `--package`, one per package:

```
# .napexrc
--package napex-packages/Nebula.signatures.json
```

- From now on, every Nebula method returns null and every void method does nothing.
- Run it again after the package is upgraded. Your fake is kept.

## 2. Fake the classes whose behaviour you need

```
napex fake Nebula.Logger error,warn,getBufferSize,saveLog --package napex-packages/Nebula.signatures.json --fakes napex-fakes
```

- Writes `napex-fakes/Nebula/Logger.cls` with the package's exact signatures for those methods, every overload included. Each one returns null, as the stub does. With `--package` and `--fakes` in `.napexrc`, the command is `napex fake Nebula.Logger error,warn,getBufferSize,saveLog`.
- Leave out the method list to get every method and constructor of the class.
- Then edit the bodies:

```apex
global class Logger {
  static List<String> buffer = new List<String>();

  global static Nebula.LogEntryEventBuilder error(String message, Exception apexException) {
    buffer.add(message + ': ' + apexException.getMessage());
    return null;
  }
  global static Integer getBufferSize() { return buffer.size(); }
  global static void saveLog() {
    for (String line : buffer) System.debug(line);
    buffer.clear();
  }
  // ...
}
```

- Any method not in the file falls back to the stub and returns null. Delete the generated ones you do not change.
- A fake may add its own members, such as a `reset()` or a counter.
- Load the fakes with `--fakes <dir>`, in `.napexrc` or on the command line.
- The command will not overwrite a fake you have edited. `--force` writes it again.
- Erased collection types in the signatures (`List`, `Map`) are written as `List<Object>` and `Map<Object, Object>`.

## Run and check

```
napex run script.apex
napex check
```

## Not yet supported

- Package properties and enum values stop with `not implemented`.
- Fakes of inner classes: fake the outer class and declare the inner class inside it by hand.
- Package triggers do not fire. Package objects and fields are not in the standard schema: `napex check` lists the ones your source uses as missing, and `check --fetch-missing` retrieves them.
