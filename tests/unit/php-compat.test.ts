import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// The site's server files (public/api) are written for PHP 7.0 and later, so none may use what PHP added since: a
// handler with newer syntax fails on every request to it, and one that calls a newer function fails when it gets
// there. tests/php/php70.php reads PHP with PHP's own tokenizer and lists what is newer. Skipped where PHP isn't installed; the deploy runs these tests on a
// machine that has it.
const hasPhp = (() => {
  try {
    execFileSync("php", ["-v"], { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
})();

const SCANNER = "tests/php/php70.php";
/** What the scanner finds in some PHP, without the line numbers. */
const newer = (code: string): string[] =>
  (JSON.parse(execFileSync("php", [SCANNER], { input: `<?php\n${code}\n`, encoding: "utf8" })).stdin as string[]).map((f) =>
    f.replace(/ \(line \d+\)$/, ""),
  );

describe.runIf(hasPhp)("the site's PHP keeps to PHP 7.0", () => {
  it("in every server file", () => {
    const files = readdirSync("public/api").filter((f) => f.endsWith(".php"));
    expect(files.length).toBeGreaterThanOrEqual(6);
    const found = JSON.parse(execFileSync("php", [SCANNER, ...files.map((f) => join("public/api", f))], { encoding: "utf8" }));
    for (const file of files) expect(found[file], file).toEqual([]);
  });

  // The scanner itself: each thing PHP 7.0 doesn't have is caught...
  it.each([
    // What failed on the live site: nullable types.
    ["function weather_reading(?string $sent): ?array { return null; }", "nullable type (7.1)"],
    ["$f = function (?int $n) use ($x) { return $n; };", "nullable type (7.1)"],
    ["function f(): void {}", "void return type (7.1)"],
    ["function f(iterable $i) {}", "iterable type (7.1)"],
    ["function f(): object { return $o; }", "object type (7.2)"],
    ["function f(mixed $m) {}", "mixed type (8.0)"],
    ["function f(): static { return $s; }", "static return type (8.0)"],
    ["function f(int|string $a) {}", "union type (8.0)"],
    ["function f(): int|false { return 1; }", "union type (8.0)"],
    ["function f(Foo|Bar $a) {}", "union type (8.0)"],
    ["[$a, $b] = $pair;", "short list syntax (7.1)"],
    ["foreach ($pairs as [$a, $b]) {}", "short list syntax (7.1)"],
    ["list('a' => $a) = $pair;", "keyed list (7.1)"],
    ["try {} catch (A | B $e) {}", "multi-catch (7.1)"],
    ["try {} catch (Exception) {}", "catch without a variable (8.0)"],
    ["f($a, $b,);", "trailing comma in a call (7.3)"],
    ["function f($a, $b,) {}", "trailing comma in a parameter list (8.0)"],
    ["$f = function () use ($a, $b,) {};", "trailing comma in a parameter list (8.0)"],
    ["$f = fn($x) => $x;", "arrow function (7.4)"],
    ["$a ??= 1;", "??= (7.4)"],
    ["$n = 1_000;", "number separator (7.4)"],
    ["$a = [...$b];", "spread in an array (7.4)"],
    ["$x = $o?->p;", "nullsafe operator (8.0)"],
    ["$x = match ($a) { 1 => 2 };", "match (8.0)"],
    ["f(name: 1);", "named argument (8.0)"],
    ["f($a, flags: 1);", "named argument (8.0)"],
    ["$x = $y ?? throw new E();", "throw as an expression (8.0)"],
    ["#[Pure]\nfunction f() {}", "attribute (8.0)"],
    ["$f = strlen(...);", "first-class callable (8.1)"],
    ["$c = $o::class;", "::class on an object (8.0)"],
    ["if (str_contains($a, 'b')) {}", "str_contains() (8.0)"],
    ["$k = \\array_key_last($a);", "array_key_last() (7.3)"],
    ["$ok = is_iterable($a);", "is_iterable() (7.1)"],
    ["json_decode($s, true, 512, JSON_THROW_ON_ERROR);", "JSON_THROW_ON_ERROR (7.3)"],
    ["$b = filter_var($v, FILTER_VALIDATE_BOOL);", "FILTER_VALIDATE_BOOL (8.0)"],
    ["try {} catch (JsonException $e) {}", "JsonException (7.3)"],
  ])("catches %s", (code, what) => {
    expect(newer(code)).toContain(what);
  });

  // ...and what PHP 7.0 has, as the handlers write it, is let through.
  it("lets PHP 7.0 through", () => {
    expect(
      newer(`
        const TOPICS = ['a' => 'b'];
        const ORIGINS = ['https://' . HOST];
        function f(string $s, array $a = [], callable $c = null, $flags = JSON_A | JSON_B): array
        {
            $ok = isset(TOPICS[$s]) && strpos($s, 'x') !== false;
            $answer = function (bool $ok, int $status) use ($a): array { return [$ok, $status]; };
            $x = $s ?? ''; $y = $a ?: []; $z = $ok ? f() : A | B; $w = $ok ? $a : null;
            list($p, $q) = $a; list(, $r) = $a;
            foreach ($a as $k => list($m, $n)) {}
            if (!$ok) throw new Exception('no');
            switch ($s) { case 'a': throw new Exception('a'); default: break; }
            try {} catch (Exception $e) {}
            $j = json_encode(['ok' => $ok], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            $b = array(1, 2,); $c2 = [1, 2,]; $d = $a[-1];
            $e = $o->str_contains($s); $g = A::array_key_last; $h = intdiv(7, 2) <=> 3; $i = random_int(1, 2);
            $t = "{$s}: ?string"; // ?string in a comment, and in a string
            f(...$a);
            return [$x, $y, $z, $answer, Foo::class];
        }
      `),
    ).toEqual([]);
  });
});
