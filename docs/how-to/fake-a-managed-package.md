# Fake a managed package

A managed package's code is hidden, so Napex cannot run it. Its methods return `null` until you write a fake.

## 1. Add the package

Read its signatures from any org where it is installed:

```sh
napex package add Nebula --target-org my-sandbox --output napex-packages/Nebula.signatures.json
```

Load the file in your [`.napexrc`](../reference/configuration.md#napexrc):

```
--package napex-packages/Nebula.signatures.json
--fakes napex-fakes
```

Your code now compiles and runs, and every Nebula method returns `null`. Often that is enough.

## 2. Write a fake

Name the class and the methods your tests depend on:

```sh
napex fake Nebula.Logger error,getBufferSize,saveLog
```

This writes `napex-fakes/Nebula/Logger.cls`. Fill in the bodies:

```apex
global class Logger {
  static List<String> buffer = new List<String>();

  global static Nebula.LogEntryEventBuilder error(String message, Exception apexException) {
    buffer.add(message + ': ' + apexException.getMessage());
    return null;
  }
  global static Integer getBufferSize() { return buffer.size(); }
  global static void saveLog() { buffer.clear(); }
}
```

Methods you leave out still return `null`. Nothing here is in `force-app`, so it is never deployed.

## After a package upgrade

Run `napex package add` again. Your fakes are kept.

## Limits

- Package properties and enum values stop with `not implemented`.
- Package triggers do not run.
- For an inner class, fake the outer class and write the inner one by hand.
- Package objects and fields are not included. `napex check --fetch-missing` retrieves those you use.
