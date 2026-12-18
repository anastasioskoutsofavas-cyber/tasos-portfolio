<?php
// Reads PHP with PHP's own tokenizer and prints, as JSON, what in it PHP 7.0 doesn't have: the syntax, functions,
// constants and classes added since, each with the version that added it and its line. The files to read are the
// arguments; with none, it reads stdin. tests/unit/php-compat.test.ts runs it over the site's server files
// (public/api), which are written for PHP 7.0 and later. It looks for what a handler of plain functions might reach
// for; it is no parser, and class features (typed properties, enums, readonly, promoted parameters) aren't looked
// for. It runs on PHP 8, whose tokenizer knows the newer syntax.

const NEWER_FUNCTIONS = [
    'is_iterable' => '7.1', 'hash_hkdf' => '7.1', 'session_create_id' => '7.1', 'mb_chr' => '7.2', 'mb_ord' => '7.2',
    'mb_scrub' => '7.2', 'spl_object_id' => '7.2', 'stream_isatty' => '7.2', 'array_key_first' => '7.3',
    'array_key_last' => '7.3', 'is_countable' => '7.3', 'hrtime' => '7.3', 'net_get_interfaces' => '7.3',
    'mb_str_split' => '7.4', 'password_algos' => '7.4', 'get_mangled_object_vars' => '7.4', 'str_contains' => '8.0',
    'str_starts_with' => '8.0', 'str_ends_with' => '8.0', 'get_debug_type' => '8.0', 'get_resource_id' => '8.0',
    'fdiv' => '8.0', 'preg_last_error_msg' => '8.0', 'array_is_list' => '8.1', 'fsync' => '8.1', 'fdatasync' => '8.1',
    'json_validate' => '8.3', 'mb_str_pad' => '8.3', 'str_increment' => '8.3', 'str_decrement' => '8.3',
    'array_find' => '8.4', 'array_find_key' => '8.4', 'array_any' => '8.4', 'array_all' => '8.4', 'mb_trim' => '8.4',
    'mb_ltrim' => '8.4', 'mb_rtrim' => '8.4', 'mb_ucfirst' => '8.4', 'mb_lcfirst' => '8.4', 'array_first' => '8.5',
    'array_last' => '8.5',
];
const NEWER_CONSTANTS = [
    'JSON_UNESCAPED_LINE_TERMINATORS' => '7.1', 'FILTER_FLAG_EMAIL_UNICODE' => '7.1', 'JSON_INVALID_UTF8_IGNORE' => '7.2',
    'JSON_INVALID_UTF8_SUBSTITUTE' => '7.2', 'PHP_FLOAT_EPSILON' => '7.2', 'PHP_FLOAT_MAX' => '7.2',
    'PHP_FLOAT_MIN' => '7.2', 'PHP_FLOAT_DIG' => '7.2', 'PHP_OS_FAMILY' => '7.2', 'PREG_UNMATCHED_AS_NULL' => '7.2',
    'PASSWORD_ARGON2I' => '7.2', 'JSON_THROW_ON_ERROR' => '7.3', 'PASSWORD_ARGON2ID' => '7.3', 'MB_CASE_FOLD' => '7.3',
    'FILTER_VALIDATE_BOOL' => '8.0', 'FILTER_FLAG_GLOBAL_RANGE' => '8.2',
];
const NEWER_CLASSES = [
    'argumentcounterror' => '7.1', 'jsonexception' => '7.3', 'weakreference' => '7.4', 'valueerror' => '8.0',
    'unhandledmatcherror' => '8.0', 'stringable' => '8.0', 'weakmap' => '8.0', 'curlhandle' => '8.0',
    'phptoken' => '8.0', 'fiber' => '8.1', 'returntypewillchange' => '8.1', 'sensitiveparameter' => '8.2',
    'override' => '8.3',
];
/** Types PHP 7.0 doesn't have: for parameters and returns, and for returns only. */
const NEWER_TYPES = ['iterable' => '7.1', 'object' => '7.2', 'mixed' => '8.0'];
const NEWER_RETURN_TYPES = ['void' => '7.1', 'static' => '8.0', 'never' => '8.1'];
const TYPE_TOKENS = [T_STRING, T_ARRAY, T_CALLABLE, T_STATIC, T_NAME_QUALIFIED, T_NAME_FULLY_QUALIFIED, T_NAME_RELATIVE];

/** @return string[] what in the code is newer than PHP 7.0, as "what (version) (line n)" */
function php70_newer(string $code): array
{
    // The tokens that mean something, as [kind, text, line]: no whitespace, comments or open tag.
    $t = [];
    $line = 1;
    foreach (token_get_all($code) as $raw) {
        if (is_array($raw)) {
            $line = $raw[2];
            if (!in_array($raw[0], [T_WHITESPACE, T_COMMENT, T_DOC_COMMENT, T_OPEN_TAG, T_CLOSE_TAG, T_INLINE_HTML], true)) {
                $t[] = $raw;
            }
            $line += substr_count($raw[1], "\n");
        } else {
            $t[] = [$raw, $raw, $line];
        }
    }
    $n = count($t);
    $kind = function (int $i) use ($t, $n) {
        return $i >= 0 && $i < $n ? $t[$i][0] : null;
    };
    // A name as written, without a leading backslash; '' for anything that isn't a word.
    $word = function (int $i) use ($t, $n): string {
        return $i >= 0 && $i < $n && is_int($t[$i][0]) ? ltrim($t[$i][1], '\\') : '';
    };
    $isType = function (int $i) use ($kind): bool {
        return in_array($kind($i), TYPE_TOKENS, true);
    };
    $isAmp = function (int $i) use ($kind): bool {
        $k = $kind($i);
        return $k === '&' || (is_int($k) && strpos(token_name($k), 'T_AMPERSAND_') === 0);
    };
    $found = [];
    $add = function (string $what, int $i) use (&$found, $t) {
        $found[] = "{$what} (line {$t[$i][2]})";
    };

    // What each open bracket opened: a parameter list ('decl'), a call or other parentheses ('call'), an array, a
    // list(), a catch, a short list, a block or an attribute.
    $stack = [];
    $top = function (string $field = 'kind') use (&$stack) {
        return $stack ? $stack[count($stack) - 1][$field] : null;
    };

    for ($i = 0; $i < $n; $i++) {
        $k = $kind($i);
        $p = $kind($i - 1);
        $w = $word($i);
        $lw = strtolower($w);

        if ($k === T_FN) $add('arrow function (7.4)', $i);
        if ($k === T_COALESCE_EQUAL) $add('??= (7.4)', $i);
        if ($k === T_NULLSAFE_OBJECT_OPERATOR) $add('nullsafe operator (8.0)', $i);
        if ($k === T_MATCH) $add('match (8.0)', $i);
        if ($k === T_ATTRIBUTE) $add('attribute (8.0)', $i);
        if (($k === T_LNUMBER || $k === T_DNUMBER) && strpos($t[$i][1], '_') !== false) $add('number separator (7.4)', $i);
        if ($k === T_THROW && in_array($p, [T_COALESCE, '?', T_DOUBLE_ARROW, '=', T_BOOLEAN_OR, T_BOOLEAN_AND, T_LOGICAL_OR, T_LOGICAL_AND, ',', '('], true))
            $add('throw as an expression (8.0)', $i);
        if ($k === T_CLASS && $p === T_DOUBLE_COLON && $kind($i - 2) === T_VARIABLE) $add('::class on an object (8.0)', $i);
        if ($k === T_ELLIPSIS && in_array($top(), ['array', 'statement'], true)) $add('spread in an array (7.4)', $i);
        if ($k === T_DOUBLE_ARROW && $top() === 'list') $add('keyed list (7.1)', $i);

        // Functions, constants and classes PHP added since, used here (not a method, property or constant of a class).
        if ($w !== '' && ($k === T_STRING || $k === T_NAME_FULLY_QUALIFIED)
            && !in_array($p, [T_OBJECT_OPERATOR, T_NULLSAFE_OBJECT_OPERATOR, T_DOUBLE_COLON, T_FUNCTION, T_CONST], true)) {
            if (isset(NEWER_FUNCTIONS[$lw]) && $kind($i + 1) === '(' && $p !== T_NEW)
                $add("{$lw}() (" . NEWER_FUNCTIONS[$lw] . ')', $i);
            if (isset(NEWER_CONSTANTS[$w]) && $kind($i + 1) !== '(')
                $add("{$w} (" . NEWER_CONSTANTS[$w] . ')', $i);
            if (isset(NEWER_CLASSES[$lw]) && (in_array($p, [T_NEW, T_INSTANCEOF, T_EXTENDS, T_IMPLEMENTS], true)
                || $top() === 'catch' || in_array($kind($i + 1), [T_DOUBLE_COLON, T_VARIABLE], true)))
                $add("{$w} (" . NEWER_CLASSES[$lw] . ')', $i);
        }

        if ($k === '(') {
            $pp = $kind($i - 2);
            if ($p === T_ARRAY) $opened = 'array';
            elseif ($p === T_LIST) $opened = 'list';
            elseif ($p === T_CATCH) $opened = 'catch';
            elseif (in_array($p, [T_FUNCTION, T_FN, T_USE], true) || ($isAmp($i - 1) && $pp === T_FUNCTION)
                || ($p === T_STRING && ($pp === T_FUNCTION || ($isAmp($i - 2) && $kind($i - 3) === T_FUNCTION))))
                $opened = 'decl';
            else $opened = 'call';
            $stack[] = ['kind' => $opened, 'after' => $p];
            if ($kind($i + 1) === T_ELLIPSIS && $kind($i + 2) === ')') $add('first-class callable (8.1)', $i);
        } elseif ($k === '[') {
            if ($p === T_AS || ($p === T_DOUBLE_ARROW && $top() === 'call' && $top('after') === T_FOREACH)) $opened = 'list-as';
            elseif ($p === null || in_array($p, [';', '{', '}'], true)) $opened = 'statement';
            else $opened = 'array';
            $stack[] = ['kind' => $opened, 'after' => $p];
        } elseif ($k === '{' || $k === T_CURLY_OPEN || $k === T_DOLLAR_OPEN_CURLY_BRACES || $k === T_ATTRIBUTE) {
            $stack[] = ['kind' => 'block', 'after' => $p];
        } elseif ($k === ')' || $k === ']' || $k === '}') {
            $closed = $stack ? array_pop($stack)['kind'] : null;
            if ($closed === 'call' && $p === ',') $add('trailing comma in a call (7.3)', $i);
            if ($closed === 'decl' && $p === ',') $add('trailing comma in a parameter list (8.0)', $i);
            if ($closed === 'catch' && $p !== T_VARIABLE) $add('catch without a variable (8.0)', $i);
            if ($closed === 'list-as' || ($closed === 'statement' && $kind($i + 1) === '=')) $add('short list syntax (7.1)', $i);
            if ($closed === 'decl' && $kind($i + 1) === ':') {
                // The return type.
                $j = $i + 2;
                if ($kind($j) === '?') {
                    $add('nullable type (7.1)', $j);
                    $j++;
                }
                $type = strtolower($word($j));
                if (isset(NEWER_RETURN_TYPES[$type])) $add("{$type} return type (" . NEWER_RETURN_TYPES[$type] . ')', $j);
                if (isset(NEWER_TYPES[$type])) $add("{$type} type (" . NEWER_TYPES[$type] . ')', $j);
                if ($kind($j + 1) === '|') $add('union type (8.0)', $j + 1);
            }
        }

        $in = $top();
        if ($in === 'decl') {
            if ($k === '?' && ($p === '(' || $p === ',')) $add('nullable type (7.1)', $i);
            $next = $kind($i + 1);
            if (isset(NEWER_TYPES[$lw]) && $isType($i) && in_array($p, ['(', ',', '?'], true)
                && ($next === T_VARIABLE || $next === T_ELLIPSIS || $next === '|' || $isAmp($i + 1)))
                $add("{$lw} type (" . NEWER_TYPES[$lw] . ')', $i);
            // A | between types that end in a parameter, not one between constants in a default value.
            if ($k === '|' && $isType($i - 1)) {
                $j = $i + 1;
                while ($isType($j) || $kind($j) === '|') $j++;
                if ($kind($j) === T_VARIABLE || $kind($j) === T_ELLIPSIS || $isAmp($j)) $add('union type (8.0)', $i);
            }
        }
        if ($in === 'catch' && $k === '|') $add('multi-catch (7.1)', $i);
        if ($in === 'call' && ($k === '(' || $k === ',') && $kind($i + 1) === T_STRING && $kind($i + 2) === ':')
            $add('named argument (8.0)', $i + 1);
    }
    return array_values(array_unique($found));
}

$files = array_slice($argv, 1);
$out = [];
if ($files === []) {
    $out['stdin'] = php70_newer((string) stream_get_contents(STDIN));
}
foreach ($files as $file) {
    $out[basename($file)] = php70_newer((string) file_get_contents($file));
}
echo json_encode($out, JSON_UNESCAPED_SLASHES);
