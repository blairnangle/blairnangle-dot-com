resource "aws_cloudfront_distribution" "cdn" {
  origin {
    domain_name = aws_s3_bucket_website_configuration.static_hosting.website_endpoint
    origin_id   = "S3-${var.domain}"

    custom_origin_config {
      http_port              = "80"
      https_port             = "443"
      origin_protocol_policy = "http-only"
      origin_ssl_protocols = [
        "TLSv1",
        "TLSv1.1",
        "TLSv1.2"
      ]
    }
  }

  enabled             = true
  is_ipv6_enabled     = true
  default_root_object = "index.html"

  aliases = [
    var.domain,
    "www.${var.domain}"
  ]

  default_cache_behavior {
    allowed_methods = [
      "GET",
      "HEAD"
    ]
    cached_methods = [
      "GET",
      "HEAD"
    ]
    target_origin_id = "S3-${var.domain}"

    forwarded_values {
      query_string = false

      cookies {
        forward = "none"
      }
    }

    viewer_protocol_policy     = "redirect-to-https"
    min_ttl                    = 0
    default_ttl                = 3600
    max_ttl                    = 31536000
    compress                   = true
    response_headers_policy_id = aws_cloudfront_response_headers_policy.headers.id
  }

  # Only canonical article paths need negotiation. Assets and explicit index.md
  # requests continue through the default behaviour without invoking functions.
  ordered_cache_behavior {
    path_pattern               = "/blog/*/"
    target_origin_id           = "S3-${var.domain}"
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    viewer_protocol_policy     = "redirect-to-https"
    min_ttl                    = 0
    default_ttl                = 3600
    max_ttl                    = 31536000
    compress                   = true
    response_headers_policy_id = aws_cloudfront_response_headers_policy.headers.id

    forwarded_values {
      query_string = false
      cookies {
        forward = "none"
      }
    }

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.article_request.arn
    }

    function_association {
      event_type   = "viewer-response"
      function_arn = aws_cloudfront_function.article_response.arn
    }
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.cert_validation.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  custom_error_response {
    error_code         = 404
    response_code      = 404
    response_page_path = "/404.html"
  }

  depends_on = [
    aws_route53_record.validation,
    aws_s3_bucket.static_hosting
  ]

  logging_config {
    bucket          = aws_s3_bucket.static_hosting.bucket_domain_name
    prefix          = "access-logs/"
    include_cookies = true
  }
}

resource "aws_cloudfront_function" "article_request" {
  name    = "blairnangle-article-request"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = file("${path.module}/article-request.js")
}

resource "aws_cloudfront_function" "article_response" {
  name    = "blairnangle-article-response"
  runtime = "cloudfront-js-2.0"
  publish = true
  code    = file("${path.module}/article-response.js")
}
